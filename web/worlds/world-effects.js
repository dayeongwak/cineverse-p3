import * as THREE from 'three';

export function animatedWater(s, material, x, z, width, depth) {
  const time={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.uWaterTime=time;
    shader.vertexShader=`
      uniform float uWaterTime;
      varying float vWaterRipple;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float a = position.x * 1.65 + position.y * .41 - uWaterTime * 1.12;
      float b = position.x * -.67 + position.y * 2.02 - uWaterTime * 1.35;
      vWaterRipple = sin(a) * .68 + sin(b) * .32;
      transformed.z += vWaterRipple * .018;
    `);
    shader.fragmentShader='varying float vWaterRipple;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb *= .96 + .13 * smoothstep(.16, .89, vWaterRipple);
    `);
  };
  const geometry=new THREE.PlaneGeometry(width,depth,Math.ceil(width*1.65),Math.ceil(depth*1.65));
  const surface=s.mesh(geometry,material,x,.025,z,1,1,1);
  surface.rotation.x=-Math.PI/2;
  surface.castShadow=false;
  surface.name='Animated bathhouse water';
  s.effects.push(t=>{time.value=t;});
}

export function emotionFloor(s, readEmotion) {
  const neutral={color:'#d09ac8',amp:.029,rate:1.8,speed:1.0};
  const uniforms={
    uTime:{value:0}, uTint:{value:new THREE.Color(neutral.color)},
    uAmplitude:{value:neutral.amp}, uFrequency:{value:neutral.rate},
    uSpeed:{value:neutral.speed}, uPower:{value:.46},
  };
  const material=new THREE.ShaderMaterial({
    uniforms,
    transparent:true,
    depthWrite:false,
    vertexShader:`
      uniform float uTime, uAmplitude, uFrequency, uSpeed;
      varying vec2 vPlot;
      varying float vWave;
      void main() {
        vPlot = (uv - .5) * 2.;
        float edge = 1. - smoothstep(.68, 1., length(vPlot));
        float ripple = sin(length(position.xy) * uFrequency - uTime * uSpeed);
        float crossWave = sin(position.x * .61 + position.y * .92 + uTime * uSpeed * .52);
        vWave = .5 + ripple * .36 + crossWave * .14;
        vec3 surface = position;
        surface.z += edge * uAmplitude * vWave;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(surface,1.);
      }`,
    fragmentShader:`
      uniform vec3 uTint;
      uniform float uPower;
      varying vec2 vPlot;
      varying float vWave;
      void main() {
        float radius = length(vPlot);
        float border = 1. - smoothstep(.64, 1., radius);
        float band = smoothstep(.67, .98, vWave) * border;
        float rim = (radius - .83) * 26.;
        float edge = exp(-rim * rim);
        vec3 color = mix(uTint * .80, uTint + vec3(.12,.11,.12), band + .16);
        gl_FragColor = vec4(color, (band * .48 + border * .13 + edge * .28) * uPower);
        #include <colorspace_fragment>
      }`,
  });
  const plot=s.mesh(new THREE.PlaneGeometry(12.2,7.9,64,44),material,0,.083,4.3,1,1,1);
  plot.rotation.x=-Math.PI/2;
  plot.castShadow=plot.receiveShadow=false;
  plot.name='Emotion vertex waves';
  const color=new THREE.Color();
  let last=0;
  s.effects.push(time=>{
    const dt=Math.min(.05,Math.max(0,time-last));
    const active=readEmotion();
    const target=active??neutral;
    const adapt=1-Math.exp(-dt*4);
    uniforms.uTime.value=time;
    uniforms.uTint.value.lerp(color.set(target.color),adapt);
    uniforms.uAmplitude.value=THREE.MathUtils.lerp(uniforms.uAmplitude.value,target.amp,adapt);
    uniforms.uFrequency.value=THREE.MathUtils.lerp(uniforms.uFrequency.value,target.rate,adapt);
    uniforms.uSpeed.value=THREE.MathUtils.lerp(uniforms.uSpeed.value,target.speed,adapt);
    uniforms.uPower.value=THREE.MathUtils.lerp(uniforms.uPower.value,active?1.0:.46,adapt);
    last=time;
  });
}
