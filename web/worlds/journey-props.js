import * as THREE from 'three';

export function suitcase(s,parent,x,y,z,color='#774e3d',scale=1) {
  const bag=new THREE.Group();
  bag.position.set(x,y,z);
  bag.scale.setScalar(scale);
  parent.add(bag);
  s.box(color,0,.27,0,.76,.53,1.03,bag);
  s.box('#b99261',0,.545,0,.79,.065,1.07,bag);
  for(const side of [-1,1]){
    s.box('#4f3b34',side*.235,.282,.526,.087,.52,.054,bag);
    s.box('#d4a778',side*.235,.380,.557,.115,.102,.022,bag);
  }
  s.box('#9e8064',0,.600,0,.205,.066,.098,bag);
  return bag;
}

export function pet(s,kind,parent,x,y,z,size=1) {
  const root=new THREE.Group();
  root.position.set(x,y,z);
  root.scale.setScalar(size);
  parent.add(root);
  if(kind==='owl'){
    s.ball('#e6ded0',0,.35,0,.18,.28,.17,root);
    s.ball('#efe5d2',0,.595,.032,.188,.171,.145,root);
    for(const side of [-1,1]){
      s.ball('#aa8c73',side*.212,.37,-.021,.074,.23,.121,root);
      s.ball('#b87d4b',side*.079,.627,.150,.048,.047,.033,root);
      s.ball('#35343c',side*.079,.627,.173,.020,.028,.016,root);
    }
    s.cone('#aa825c',0,.560,.178,.042,.089,root).rotation.x=Math.PI/2;
  } else if(kind==='cat'){
    s.ball('#ad8266',0,.236,-.082,.17,.21,.25,root);
    s.ball('#c69b74',0,.381,.091,.161,.139,.15,root);
    for(const side of [-1,1]){
      s.cone('#a37d6b',side*.088,.527,.083,.068,.17,root);
      s.ball('#587359',side*.069,.407,.217,.033,.031,.018,root);
    }
    const tail=s.mesh(new THREE.TorusGeometry(.156,.035,6,16,Math.PI*1.6),s.paint('#97775f'),
      -.05,.197,-.308,1,1,1,root);
    tail.rotation.y=.8;
  } else if(kind==='mouse'){
    s.ball('#a1a098',0,.11,-.02,.158,.112,.135,root);
    s.ball('#b8ae9e',0,.167,.101,.112,.115,.098,root);
    for(const x of [-.078,.078])s.ball('#d7b3a8',x,.250,.076,.054,.055,.037,root);
    s.ball('#575362',0,.131,.190,.038,.031,.027,root);
  } else if(kind==='bird'){
    s.ball('#554b5d',0,.166,0,.112,.144,.153,root);
    s.ball('#5a5063',0,.263,.082,.101,.10,.097,root);
    s.cone('#a48b73',0,.228,.172,.041,.082,root).rotation.x=Math.PI/2;
  } else {
    s.ball('#758365',0,.097,0,.166,.105,.176,root);
    for(const side of [-1,1]){
      s.ball('#99a178',side*.092,.171,.099,.070,.067,.065,root);
      s.ball('#494a48',side*.092,.186,.150,.035,.027,.018,root);
    }
  }
  return root;
}

export function luggage(s,parent,kind,variant=0) {
  const trolley=new THREE.Group();
  trolley.name='Luggage trolley';
  trolley.position.set(.13,0,.93);
  parent.add(trolley);
  const metal='#6b5d55';
  for(const side of [-1,1]){
    const tyre=s.column('#3d3a3c',side*.338,.136,-.305,.131,.098,trolley);
    tyre.rotation.z=Math.PI/2;
    s.column(metal,side*.315,.51,-.342,.031,.79,trolley);
    s.box(metal,side*.279,.211,.005,.045,.094,.74,trolley);
  }
  s.box(metal,0,.900,-.365,.72,.056,.068,trolley);
  s.box('#9a7b63',0,.224,.033,.672,.091,.872,trolley);
  const colors=['#85583e','#66524a','#944936','#77543d'];
  suitcase(s,trolley,0,.270,.061,colors[variant%4],.79);
  if(kind==='bag'){
    suitcase(s,trolley,.014,.753,-.047,colors[(variant+1)%4],.57);
    return {trolley,animal:null};
  }
  const base=.757;
  if(kind==='owl'){
    s.column('#795c4e',0,base,.059,.216,.056,trolley);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      s.column('#b28d5e',Math.cos(a)*.209,base+.247,.059+Math.sin(a)*.209,.010,.47,trolley);
    }
    s.cone('#a58661',0,base+.50,.059,.218,.14,trolley);
    return {trolley,animal:pet(s,kind,trolley,0,base+.017,.063,.67)};
  }
  s.box('#9f8062',0,base+.03,.079,.47,.063,.36,trolley);
  return {trolley,animal:pet(s,kind,trolley,0,base+.057,.079,.71)};
}
