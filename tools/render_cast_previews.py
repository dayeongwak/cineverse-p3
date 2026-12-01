"""Create non-game schematic mesh preview; actual runtime has expressive faces."""
import sys
from pathlib import Path
import numpy as np
import trimesh
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
from matplotlib.colors import to_rgba

D=Path(__file__).resolve().parent.parent
fig=plt.figure(figsize=(15,9),dpi=145)
ids=['harry','hermione','ron','mario','luigi','peach','elsa','anna']
for index,who in enumerate(ids):
    ax=fig.add_subplot(2,4,index+1,projection='3d')
    sc=trimesh.load(D/'assets/models/original-cast'/f'{who}.glb',force='scene')
    for node in sc.graph.nodes_geometry:
        matrix, gname=sc.graph.get(node)
        mesh=sc.geometry[gname]
        vertices=trimesh.transform_points(mesh.vertices,matrix)
        is_mario=who in ('mario','luigi','peach')
        group=node.split('-')[0]
        sx=.29 if is_mario else .30
        by={'Head':(0,1.475 if is_mario else 1.79,0),'Torso':(0,.93 if is_mario else .95,0),
            'Figure':(0,0,0), 'ArmL':(-sx,1.07 if is_mario else 1.35,0),
            'ArmR':(sx,1.07 if is_mario else 1.35,0),
            'LegL':(-.15,.56 if is_mario else .76,0),
            'LegR':(.15,.56 if is_mario else .76,0)}.get(group,(0,0,0))
        vertices+=np.array(by)
        if len(mesh.faces)>1200:
            select=np.linspace(0,len(mesh.faces)-1,1200,dtype=int)
        else: select=np.arange(len(mesh.faces))
        polys=vertices[mesh.faces[select]][:,:,[0,2,1]]
        m=mesh.visual.material
        rgb=np.array(m.baseColorFactor[:3],dtype=float)/255
        col=tuple(rgb)
        poly=Poly3DCollection(polys,facecolors=[(*col,1)]*len(polys),linewidths=0,edgecolors='none',zsort='average')
        ax.add_collection3d(poly)
    # The game keeps its own animated skin/eyes; add face only for the asset silhouette preview.
    face=trimesh.creation.icosphere(subdivisions=2,radius=1)
    ww=.238 if who=='peach' else .297
    face.vertices*=np.array([ww,.31,.24]);face.vertices+=np.array([0,1.555 if who in ('mario','luigi','peach') else 1.87,0])
    ax.add_collection3d(Poly3DCollection(face.vertices[face.faces][:,:,[0,2,1]],facecolors='#efc5aa',linewidths=0,zsort='average'))
    ax.view_init(elev=12,azim=65)
    ax.set_xlim(-.78,.78);ax.set_ylim(-1.0,1.0);ax.set_zlim(-.02,2.25)
    ax.set_box_aspect([1.45,1.1,2.25]);ax.set_axis_off();ax.set_title(who.title(),fontsize=16,fontweight='bold')
fig.suptitle('Authored modular 3D cast — mesh previews (not game screenshots)',fontsize=19,weight='bold')
fig.subplots_adjust(left=.03,right=.98,top=.90,bottom=.02,hspace=.15,wspace=.02)
out=D/'submission-support/cast-mesh-previews.png'
fig.savefig(out,facecolor='#f1f1f1');print(out)
