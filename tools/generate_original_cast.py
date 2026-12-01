#!/usr/bin/env python3
"""Create the project's eight authored, game-ready modular 3D character assets.

Each GLB contains Head/Torso/Figure/ArmL/ArmR/LegL/LegR groups. The existing
Three.js joints animate these components; the existing continuous facial mesh
and expression animation are deliberately kept. No movie textures or ripped
models are used. Authoring: this project; generator: numpy + trimesh.

Run from project root: python tools/generate_original_cast.py
"""
from pathlib import Path
import math
import numpy as np
import trimesh
from trimesh.visual.material import PBRMaterial

OUT = Path(__file__).resolve().parent.parent / 'assets/models/original-cast'
OUT.mkdir(parents=True, exist_ok=True)
TAU = math.pi * 2


def mat(hex_color, name=None, rough=.70, metal=0., alpha=1., emissive=None):
    color = hex_color.lstrip('#')
    vals = [int(color[i:i+2],16) for i in (0,2,4)]
    return PBRMaterial(name=name or hex_color, baseColorFactor=vals+[int(255*alpha)],
                       roughnessFactor=rough,metallicFactor=metal, doubleSided=True,
                       alphaMode='BLEND' if alpha < .99 else 'OPAQUE',
                       emissiveFactor=emissive)


class Composer:
    def __init__(self, name):
        self.name=name; self.scene=trimesh.Scene();self.count=0
        for group in ('Head','Torso','Figure','ArmL','ArmR','LegL','LegR'):
            self.scene.graph.update(frame_to=group,frame_from=self.scene.graph.base_frame,matrix=np.eye(4))
    def add(self, geo, group, color, label, rough=.7, metal=0, alpha=1):
        assert group in ('Head','Torso','Figure','ArmL','ArmR','LegL','LegR')
        self.count+=1
        geo.visual=trimesh.visual.TextureVisuals(material=mat(color, label, rough, metal, alpha))
        self.scene.add_geometry(geo, geom_name=f'{self.name}-{label}-{self.count}',
                                node_name=f'{group}-{label}-{self.count}',parent_node_name=group)
    def finish(self):
        path=OUT/f'{self.name}.glb';path.write_bytes(self.scene.export(file_type='glb'))
        reloaded=trimesh.load(path,force='scene'); assert all(x in reloaded.graph.nodes for x in ('Head','Torso','Figure','ArmL','ArmR','LegL','LegR'))
        print(f'{path.name}: {len(reloaded.geometry)} meshes, {sum(len(m.faces) for m in reloaded.geometry.values()):,} triangles, {path.stat().st_size:,} B')


def lathe(rings, segs=40, z_ratio=1., center_x=0, center_z=0, wave=0):
    verts=[]; faces=[]
    for ridx, (y,rx) in enumerate(rings):
        for j in range(segs):
            a=TAU*j/segs
            # Anisotropic sweeping fabric silhouette, continuous around the body.
            r=rx*(1+wave*.045*math.sin(5*a+1.7*ridx))
            verts.append([center_x+math.cos(a)*r, y,center_z+math.sin(a)*r*z_ratio])
    for i in range(len(rings)-1):
        for j in range(segs):
            k=(j+1)%segs;a=i*segs+j;b=i*segs+k;c=(i+1)*segs+j;d=(i+1)*segs+k
            faces.extend([[a,c,b],[b,c,d]])
    m=trimesh.Trimesh(vertices=verts,faces=faces,process=False)
    m.fix_normals(); return m


def ellipsoid(x,y,z,sx,sy,sz,sub=2):
    m=trimesh.creation.icosphere(subdivisions=sub,radius=1.)
    m.vertices=np.asarray(m.vertices)*[sx,sy,sz]+[x,y,z]
    return m


def box(x,y,z,sx,sy,sz):
    m=trimesh.creation.box(extents=[sx,sy,sz]);m.apply_translation([x,y,z]);return m


def smooth_polyline(pts,res=5):
    a=np.array(pts,dtype=float);out=[]
    for i in range(len(a)-1):
        p0=a[max(i-1,0)];p1=a[i];p2=a[i+1];p3=a[min(i+2,len(a)-1)]
        for j in range(res):
            t=j/res
            out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t))
    out.append(a[-1]);return np.array(out)


def tube(points,radius=.03,segments=7,res=5,oval=1.0):
    pts=smooth_polyline(points,res)
    vertices=[];faces=[]
    for i,p in enumerate(pts):
        t=pts[min(len(pts)-1,i+1)]-pts[max(0,i-1)];t/=max(np.linalg.norm(t),1e-6)
        other=np.array([0.,0.,1.]) if abs(np.dot(t,[0,0,1]))<.92 else np.array([0.,1.,0.])
        u=np.cross(t,other);u/=max(np.linalg.norm(u),1e-6)
        v=np.cross(t,u)
        for j in range(segments):
            a=TAU*j/segments;vertices.append(p+radius*(u*math.cos(a)+v*math.sin(a)*oval))
    for i in range(len(pts)-1):
        for j in range(segments):
            k=(j+1)%segments;a=i*segments+j;b=i*segments+k;c=(i+1)*segments+j;d=(i+1)*segments+k
            faces.extend([[a,b,c],[b,d,c]])
    m=trimesh.Trimesh(vertices=vertices,faces=faces,process=False)
    m.fix_normals();return m


def ring(x,y,z,r,thick=.012,segs=36):
    g=trimesh.creation.torus(major_radius=r,minor_radius=thick,major_sections=segs,minor_sections=7)
    # default torus axis +Z; turn into y-facing circle
    g.apply_transform(trimesh.transformations.rotation_matrix(math.pi/2,[1,0,0]))
    g.apply_translation([x,y,z]);return g


def cap(width,length,depth,front=.21,back=-.19,side=-.055):
    vertices=[];faces=[];n=48;m=15
    for j in range(m+1):
        for i in range(n):
            a=TAU*i/n;forward=math.sin(a)
            # Hairline stays above face and eyes, dipping to ears and lower back.
            edge=side+(front-side)*max(0,forward)**1.5+(back-side)*max(0,-forward)**1.3
            edge+=.012*math.sin(3*a+1.2)
            mx=np.clip((edge-.08)/(length*1.04),-.9,.99)
            theta=math.acos(mx)*j/m
            vertices.append([-math.cos(a)*math.sin(theta)*width*1.07,
                             .08+math.cos(theta)*length*1.053,
                             math.sin(a)*math.sin(theta)*depth*1.07])
    for j in range(m):
        for i in range(n):
            k=(i+1)%n;a=j*n+i;b=j*n+k;c=(j+1)*n+i;d=(j+1)*n+k
            faces.extend([[a,c,b],[b,c,d]])
    g=trimesh.Trimesh(vertices=vertices,faces=faces,process=False)
    g.fix_normals();return g


def fitted_front(ys, widths, zbase=.232, curve=.035, segs=14):
    """A small cloth surface curved around the chest, not an oval sticker."""
    verts=[];faces=[]
    for i,(y,w) in enumerate(zip(ys,widths)):
        for j in range(segs+1):
            t=(j/segs)*2-1
            verts.append([w*t,y,zbase+curve*(1-t*t)])
    for i in range(len(ys)-1):
        for j in range(segs):
            a=i*(segs+1)+j;b=a+1;c=a+segs+1;d=c+1
            faces.extend([[a,c,b],[b,c,d]])
    m=trimesh.Trimesh(vertices=verts,faces=faces,process=False)
    m.fix_normals();return m


def simple_robe(c, body='#33313b', liner='#8b3542', tie='#b86f4f', hair='#50392e', warm=False):
    # 3D overlaid, two-piece robe tailored around the animated chest.
    c.add(lathe([(-.74,.40),(-.52,.37),(-.28,.345),(.05,.315),(.31,.355),(.50,.31),(.61,.17)],42,.71),
          'Torso',body,'cloth-robe',.88)
    # Inner vest and collar curve above front of robe, with no flat 2D sticker.
    c.add(fitted_front([.16,.26,.39,.55],[.015,.075,.15,.20],.244,.044),'Torso','#deded6','tailored-linen-shirt',.85)
    c.add(tube([[-.22,.53,.22],[-.10,.40,.31],[0,.25,.35],[.10,.40,.31],[.22,.53,.22]],.027,9),
          'Torso',liner,'folded-robe-lapel',.83)
    c.add(tube([[0,.45,.318],[0,.22,.35],[.015,-.06,.338]],.022,8),
          'Torso',tie,'wool-tie',.83)
    for side in [-1,1]:
        c.add(tube([[side*.23,.47,.197],[side*.29,.18,.215],[side*.34,-.32,.18],[side*.365,-.71,.18]],.021,8),
              'Torso',liner,'robe-edging',.87)
        c.add(ellipsoid(0,-.24,0,.14,.26,.125,2),'ArmL' if side==-1 else 'ArmR',body,'robe-sleeve',.87)
        c.add(ellipsoid(side*.018,-.52,.018,.071,.095,.068,2),'ArmL' if side==-1 else 'ArmR','#ecc9ac','hand',.67)
        c.add(ellipsoid(0,-.29,0,.122,.32,.126,2),'LegL' if side==-1 else 'LegR','#34323a','trouser-leg',.88)
        c.add(ellipsoid(0,-.68,.075,.156,.099,.222,2),'LegL' if side==-1 else 'LegR','#2d292c','shoe-leather',.47)
    c.add(tube([[-.22,.53,.185],[0,.40,.31],[.23,.53,.185]],.028,8),'Torso','#efece4','shirt-collar',.79)


def school_hair(c,ident,hair):
    w=.275;l=.33;d=.264
    c.add(cap(w,l,d,front=.235,back=-.19), 'Head', hair, 'sculpted-scalp',.68)
    if ident=='harry':
        for i in range(10):
            x=-.26+i*.058; y=.30+.025*math.sin(i*1.7)
            c.add(tube([[x-.04,y,-.08],[x-.01,y+.042,.05],[x-.045,y-.016,.20]],.022+(i%3)*.004,8),
                  'Head',hair if i%3 else '#483d38','swept-hair',.68)
    if ident=='ron':
        for i in range(9):
            x=-.25+i*.06;y=.29+(.01 if i%2 else .04)
            c.add(tube([[x,y,.02],[x+.018,y-.016,.17],[x-.029,y-.082,.24]],.024,8),'Head',
                  '#bf754b' if i%3 else '#a55935','ginger-fringe',.70)
    if ident=='hermione':
        for side in (-1,1):
            for j in range(9):
                x=side*(.19+(j%3)*.021);z=-.10+(j//3)*.10
                c.add(tube([[side*.15,.29,z],[x+side*.025,.10,z+.05],
                            [x+side*.012,-.10,z+.015],[x+side*.038,-.28,z+.08],
                            [x+side*.035,-.43,z-.035]],.032-(j%3)*.002,9),
                      'Head', '#7a4c37' if j%3 else '#9e6c49','natural-waves',.69)


def frozen_hair(c,who):
    hair='#f0e0b1' if who=='elsa' else '#a95e35'
    strands=['#f7e9c6','#d9c89b','#f1ddb0'] if who=='elsa' else ['#cd8350','#99502d','#e3a16b']
    c.add(cap(.275,.335,.266,front=.225,back=-.15,side=-.052),'Head',hair,'swept-hair-shell',.55)
    # Complete sweep around the forehead rather than disconnected pearl shapes.
    for i in range(7):
        x=-.23+i*.07
        c.add(tube([[x-.035,.36,-.028],[x+.10,.36,.11],[x+.08,.265,.235]],.023+(i%2)*.006,9),
              'Head',strands[i%3],'side-swept-fringe',.57)
    n_braid=1 if who=='elsa' else 2
    for side in ([1] if who=='elsa' else [-1,1]):
        for strand in range(3):
            pts=[]
            for k in range(18):
                t=k/17
                base_x=side*(.23+.07*math.sin(t*math.pi))
                base_y=.10-t*.69
                base_z=.04+.16*t
                phase=t*math.pi*11+TAU*strand/3
                pts.append([base_x+.03*math.cos(phase),base_y,base_z+.036*math.sin(phase)])
            c.add(tube(pts,.027,7,2), 'Head',strands[strand],f'{who}-woven-plait',.52)
        c.add(tube([[side*.26,-.55,.18],[side*.26,-.63,.185]],.037,8),'Head',
              '#d8c7af' if who=='elsa' else '#b04b69','braid-band',.6)


def frozen_dress(c,who):
    elsa=who=='elsa'
    core='#62b8d3' if elsa else '#253e75'
    skirt='#8cd8ea' if elsa else '#356a9e'
    trim='#e7f9ff' if elsa else '#a04e7b'
    c.add(lathe([(-.35,.20),(-.18,.265),(.08,.22),(.29,.225),(.47,.225),(.60,.19)],40,.80),
          'Torso', core,'fitted-satin-bodice',.34 if elsa else .78,.08)
    c.add(lathe([(.06,.58),(.17,.54),(.35,.46),(.53,.34),(.72,.235),(.91,.19)],48,.94,wave=.8),
          'Figure', skirt,'flowing-skirt',.38 if elsa else .86,.0)
    c.add(ring(0,.065,0,.581,.013,48),'Figure',trim,'stitched-hem',.40)
    # Actual layered translucent fabric with 3D cross-section, not a flat rectangle.
    if elsa:
        for i in (-1,0,1):
            x=i*.17
            c.add(tube([[x,.99,-.18],[x*.8,.68,-.42],[x*1.9,.20,-.91],[x*2.1,.045,-1.2]],.034,9),
                  'Figure','#e2f5ff','long-ice-cape-edge',.22,0,.74)
        for side in (-1,1):
            c.add(tube([[side*.17,.49,.17],[side*.11,.18,.242],[side*.17,-.25,.19]],.025,8),
                  'Torso','#d5eff6','satin-seam',.27)
        c.add(ellipsoid(0,.12,.255,.105,.09,.034,2),'Torso','#c2f0f3','snowflake-bodice',.27)
    else:
        for side in (-1,1):
            c.add(tube([[side*.20,.50,.17],[side*.10,.23,.26],[side*.18,-.10,.26]],.022,8),
                  'Torso','#b98254','embroidered-seam',.58)
            c.add(tube([[side*.22,.50,-.17],[side*.32,.12,-.33],[side*.43,-.32,-.34]],.043,9),
                  'Torso','#93375e','magenta-cape-fold',.71)
    for side in (-1,1):
        target='ArmL' if side==-1 else 'ArmR'
        c.add(ellipsoid(0,-.23,0,.091,.29,.083,2),target, '#c8eff2' if elsa else '#5e82a7',
              'long-sleeve',.59)
        c.add(ellipsoid(side*.018,-.51,.020,.073,.09,.075,2),target, '#f2d1b9','hand',.55)
        c.add(ellipsoid(0,-.28,0,.091,.32,.095,1),'LegL' if side==-1 else 'LegR','#404253','covered-leg',.86)
        c.add(ellipsoid(0,-.68,.06,.142,.077,.182,1),'LegL' if side==-1 else 'LegR','#3c3b56','boot',.44)
    if elsa:
        # Right-hand glove: extra named part permits glove removal in mountain scene.
        c.add(ellipsoid(.018,-.51,.022,.083,.11,.079,2),'ArmR','#394e7a','ElsaGlove',.52)


def plumber(c,who):
    mario=who=='mario'; top='#dc3b3a' if mario else '#439b45'; blue='#2854a4'
    hair='#40302d'; bill=top
    c.add(cap(.305,.302,.244,front=.22,back=-.14,side=-.03),'Head',hair,'under-cap-hair',.76)
    # Cap crown is a smooth, tapered dome. Brim projects over the face.
    c.add(lathe([(.15,.313),(.25,.313),(.38,.274),(.438,.17),(.454,.045)],38,.90,center_z=-.015),
          'Head',top,'cap-crown',.74)
    c.add(ellipsoid(0,.176,.230,.302,.037,.195,2),'Head',bill,'cap-visor',.66)
    c.add(ring(0,.252,.258,.070,.008,30),'Head','#f6f0e5','cap-badge-outline',.62)
    c.add(ellipsoid(0,.254,.269,.048,.047,.014,2),'Head','#e9e7e3','cap-badge',.63)
    c.add(lathe([(-.33,.303),(-.23,.31),(.05,.293),(.29,.31),(.48,.20)],40,.76),
          'Torso', top,'plumber-workshirt',.82)
    # Blue overalls as physical fabric volumes rather than flat bib sticker.
    c.add(lathe([(-.36,.318),(-.18,.324),(-.03,.310)],40,.82),'Torso',blue,'overalls-waist',.81)
    c.add(fitted_front([-.20,-.07,.08,.23],[.21,.214,.18,.143],.252,.05),'Torso',blue,'tailored-overalls-bib',.80)
    for side in (-1,1):
        c.add(tube([[side*.222,.48,.02],[side*.225,.36,.18],[side*.173,.20,.279]],.046,10),
              'Torso',blue,'overalls-strap',.80)
        c.add(ellipsoid(side*.172,.188,.301,.041,.041,.021,2),'Torso','#e9c060','button-brass',.40,.7)
        target='ArmL' if side==-1 else 'ArmR'
        c.add(ellipsoid(0,-.21,0,.115,.255,.108,2),target, top,'sleeve',.85)
        c.add(ellipsoid(side*.034,-.375,.041,.108,.115,.112,2),target, '#fff4e7','glove',.48)
        c.add(ellipsoid(0,-.26,0,.14,.29,.13,2),'LegL' if side==-1 else 'LegR',blue,'denim-pant-leg',.88)
        c.add(ellipsoid(0,-.50,.09,.160,.108,.235,2),'LegL' if side==-1 else 'LegR','#704537','brown-shoes',.51)


def princess(c):
    c.add(cap(.237,.304,.246,front=.24,back=-.17,side=-.03),'Head','#f4c457','full-golden-hair',.52)
    # Wide sweeping locks follow the head joint all the way to the shoulders.
    for side in [-1,1]:
        for i in range(5):
            x=side*(.19+.015*i)
            c.add(tube([[x*.6,.32,-.11],[x,.20,-.07],[x+side*.044,-.06,-.025],
                        [x+side*.035,-.37,-.11]],.037,10),
                  'Head','#f9d878' if i%2 else '#e3ae3d','princess-hair-wave',.52)
    # Real crown band and tapered metal spires.
    c.add(lathe([(.299,.130),(.319,.145),(.335,.12)],32,.75),'Head','#deb351','gold-crown',.31,.65)
    for i in range(5):
        x=-.11+.055*i
        c.add(tube([[x,.32,.02],[x,.45+(i%2)*.027,.045]],.025,8),'Head','#f5d068','crown-prong',.26,.78)
    c.add(ellipsoid(0,.405,.063,.038,.048,.026,2),'Head','#ed6380','crown-jewel',.19,.12)
    c.add(lathe([(-.36,.22),(-.22,.24),(.02,.215),(.26,.225),(.43,.200)],40,.82),
          'Torso','#f3a5bf','satin-corset',.39)
    c.add(lathe([(.03,.73),(.09,.76),(.26,.72),(.48,.61),(.66,.45),(.80,.23)],52,.94,wave=.55),
          'Figure','#ec81ab','ballgown-bell',.48)
    # Raised front drapes that fold towards the waist.
    for side in (-1,1):
        for i in range(3):
            c.add(tube([[side*(.19+i*.03),.76,.16],
                        [side*(.34+i*.06),.52,.37],[side*(.54+i*.04),.25,.33],
                        [side*(.61+i*.03),.10,.16]],.021,9),'Figure',
                  '#f6b6d0' if i%2 else '#f9c8d7','draped-skirt-fold',.54)
        target='ArmL' if side==-1 else 'ArmR'
        c.add(ellipsoid(0,-.20,0,.104,.26,.093,2),target,'#f4b3d1','pink-puff-sleeve',.53)
        c.add(ellipsoid(side*.033,-.36,.032,.089,.10,.092,2),target,'#f8e5dc','evening-glove',.5)
        c.add(ellipsoid(0,-.23,0,.10,.30,.10,1),'LegL' if side==-1 else 'LegR','#f1a7ba','hidden-leg',.7)
        c.add(ellipsoid(0,-.45,.06,.135,.07,.17,1),'LegL' if side==-1 else 'LegR','#dd76a2','heel',.36)
    c.add(ring(0,.054,0,.735,.014,52),'Figure','#ffdbdf','satin-hem',.51)
    c.add(tube([[-.18,.43,.18],[0,.34,.29],[.18,.43,.18]],.018,9),'Torso','#ffe4d9','lace-collar',.64)


def build():
    for who in ('harry','hermione','ron'):
        c=Composer(who)
        robe={'harry':'#292a35','hermione':'#323139','ron':'#302d35'}[who]
        simple_robe(c,body=robe,liner='#863743',tie='#a76d47')
        school_hair(c,who,{'harry':'#342e29','hermione':'#825540','ron':'#b66a38'}[who])
        if who=='harry':
            for side in [-1,1]:
                c.add(ring(side*.103,.125,.310,.087,.010,36),'Head','#49383d','eyeglasses',.30,.60)
            c.add(tube([[-.025,.126,.31],[0,.144,.325],[.025,.126,.31]],.008,8),'Head','#46373d','spectacle-bridge',.31,.65)
            c.add(tube([[.075,.29,.268],[.095,.267,.270],[.075,.25,.269],[.095,.233,.267]],.009,8),
                  'Head','#a35a59','lightning-scar',.75)
        c.finish()
    for who in ('elsa','anna'):
        c=Composer(who); frozen_hair(c,who); frozen_dress(c,who); c.finish()
    for who in ('mario','luigi'):
        c=Composer(who); plumber(c,who); c.finish()
    c=Composer('peach');princess(c);c.finish()

if __name__=='__main__':build()
