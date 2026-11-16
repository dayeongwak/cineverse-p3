import * as THREE from 'three';

export function createSnowfall(parent, width, depth, height=10) {
  const count=Math.min(1080,Math.round(width*depth*.91));
  const seeds=[];
  for(let i=1;i<=count;i++)seeds.push(i*.61803399%1,i*.75487767%1,i*.56984029%1);
  const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(seeds,3));
  const uniforms={uTime:{value:0},uSpan:{value:new THREE.Vector3(width,height,depth)}};
  const material=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float uTime;
      uniform vec3 uSpan;
      varying float vOpacity;
      void main(){
        float fall = fract(position.y - uTime * mix(.073,.177,position.z));
        float wind = fract(position.x + uTime * mix(.010,.025,position.y));
        vec3 point = vec3(
          (wind-.5)*uSpan.x + sin(uTime*1.4+position.z*13.)*.36,
          .14+fall*uSpan.y,
          (position.z-.5)*uSpan.z + cos(uTime*.88+position.x*11.)*.44
        );
        vec4 view = modelViewMatrix * vec4(point,1.);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(mix(25.,60.,position.y)/max(.1,-view.z),1.9,11.);
        vOpacity = smoothstep(0.,.12,fall)*(1.-smoothstep(.79,1.,fall))*smoothstep(.25,1.5,-view.z);
      }`,
    fragmentShader:`
      varying float vOpacity;
      void main(){
        float r = length((gl_PointCoord-.5)*2.);
        float coverage = 1.-smoothstep(.44,1.,r);
        gl_FragColor = vec4(.86,.95,1.,coverage*vOpacity*.9);
        #include <colorspace_fragment>
      }`,
  });
  const points=new THREE.Points(geometry,material);
  points.name='Arendelle snowfall';
  points.frustumCulled=false;
  parent.add(points);
  return {points, update(time){uniforms.uTime.value=time;}};
}
