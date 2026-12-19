/* Original procedural scenery for Jinglianshan. Y is up. The front faces +Z. */
(() => {
  'use strict'
  const {sin,cos,PI,hypot} = Math, tau = 2*PI, sides = [-1,1]
  const ink=0x242439, jade=0x19535b, tile=0x266974, wood=0x713434,
    red=0xc34132, gold=0xf3b354, paper=0xffe7b5, stone=0xa2b1af, fire=0xff9337
  const vertex = `
    attribute vec3 point;
    attribute vec4 pigment;
    uniform vec3 eye, right, up, forward;
    uniform vec2 lens;
    uniform float pass;
    uniform vec4 walker;
    uniform float stride;
    varying vec4 tint;
    varying vec3 world;
    void main(){
      world=point;
      if(pass==3.){
        vec2 p=point.xz;
        if(point.y<.65) p.y+=sign(p.x)*stride*.22;
        world.xz=walker.xy+vec2(dot(p,walker.zw),dot(p,vec2(-walker.w,walker.z)));
        world.y+=abs(stride)*.06;
      }
      tint=pigment;
      if(pass==0.){
        gl_Position=vec4(point.xy,0.99999,1.);
      }else{
        vec3 d=vec3(world.x,world.y*sign(pass),world.z)-eye;
        float z=dot(d,forward);
        gl_Position=vec4(vec2(dot(d,right),dot(d,up))*lens,z*1.001-.4002,z);
        gl_PointSize=clamp(5.*lens.y*360./max(1.,z)*pigment.a,2.,180.);
      }
    }`
  const fragment = `
    precision highp float;
    varying vec3 world;
    varying vec4 tint;
    uniform vec3 eye, right, up, forward;
    uniform vec2 lens;
    uniform float pass, night;
    uniform vec2 twilight;
    float hash(vec2 p){return fract(sin(dot(p,vec2(43.941,17.31)))*1328.51);}
    void main(){
      vec3 mist=mix(vec3(1.,.882,.734),vec3(.195,.286,.436),night);
      vec3 lake=mix(vec3(.08,.406,.47),vec3(.024,.078,.148),night);
      float low=twilight.x+twilight.y;
      mist=mix(mist,vec3(1.,.77,.51),twilight.x);
      mist=mix(mist,vec3(1.,.87,.72),twilight.y);
      vec3 col;
      if(pass==0.){
        vec3 ray=normalize(forward+right*world.x/lens.x+up*world.y/lens.y);
        float h=abs(ray.y);
        vec3 sky=mix(vec3(.205,.615,.757),vec3(.025,.039,.122),night);
        sky=mix(sky,vec3(.36,.28,.51),twilight.x);
        sky=mix(sky,vec3(.37,.54,.78),twilight.y);
        col=mix(mist,sky,smoothstep(0.,.46,h));
        float sun=distance(vec3(ray.x,h,ray.z),normalize(vec3(-.45+.9*twilight.y,.28-.19*low,-1.)));
        col+=vec3(1.,.77,.42)*(.43*exp(-6.*sun)+.65*(1.-smoothstep(.058,.06,sun)));
        vec2 grid=vec2(atan(ray.x,ray.z),ray.y)*160.;
        col+=night*step(.985,hash(floor(grid)))*(1.-smoothstep(.0,.22,length(fract(grid)-.5)));
        if(ray.y<0.) col=mix(col,lake,.34+min(.58,h));
      }else if(pass==2.){
        float l=max(0.,1.-2.*length(gl_PointCoord-.5));
        gl_FragColor=vec4(tint.rgb,l*l*(.14+.55*night+.21*low));
        return;
      }else{
        float d=distance(eye,world);
        col=mix(tint.rgb,tint.rgb*vec3(.26,.39,.61),night*(1.-tint.a));
        col*=mix(vec3(1.),vec3(1.09,.77,.63),twilight.x*(1.-tint.a));
        col*=mix(vec3(1.),vec3(.93,.88,.98),twilight.y*(1.-tint.a));
        col+=tint.a*vec3(.17,.1,.025);
        float fog=smoothstep(23.,147.,d)+.38*smoothstep(36.,70.,d)*exp(-.16*max(0.,world.y));
        col=mix(col,mist,min(.95,fog)*(1.-.55*tint.a));
        if(pass<0.){
          vec3 surface=mix(eye,vec3(world.x,-world.y,world.z),eye.y/(eye.y+world.y));
          float wave=sin(34.*surface.z+1.8*sin(surface.x*2.+surface.z*3.));
          float streak=hash(floor(surface.xz*vec2(.6,19.)));
          col=mix(col,lake,.48+.16*wave+.14*streak)+.18*step(.94,streak);
        }
      }
      gl_FragColor=vec4(col,1.);
    }`

  const stalls=[[-10,-3.6],[0,0],[10,-3.6]]
  function model(view,facade,stations){
    const mesh=[], lights=[]
    let seed=7319
    function random(){seed=seed*16807%2147483647; return seed/2147483647}
    function push(buffer,p,c,k,e){
      buffer.push(...p,(c>>16)*k/255,((c>>8)&255)*k/255,(c&255)*k/255,e)
    }
    function face(a,b,c,d,color,e=0){
      const u=b.map((x,i)=>x-a[i]), v=c.map((x,i)=>x-a[i])
      const x=u[1]*v[2]-u[2]*v[1], y=u[2]*v[0]-u[0]*v[2], z=u[0]*v[1]-u[1]*v[0]
      const k=.61+.44*Math.abs(-.52*x+.81*y+.27*z)/(hypot(x,y,z)||1)+e*.26
      for(const p of d?[a,b,c,a,c,d]:[a,b,c]) push(mesh,p,color,k,e)
    }
    function box(x,y,z,w,h,d,c,e=0){
      const p=(i,j,k)=>[x+i*w/2,y+j*h/2,z+k*d/2]
      for(const s of sides){
        face(p(s,-1,-1),p(s,1,-1),p(s,1,1),p(s,-1,1),c,e)
        face(p(-1,s,-1),p(1,s,-1),p(1,s,1),p(-1,s,1),c,e)
        face(p(-1,-1,s),p(1,-1,s),p(1,1,s),p(-1,1,s),c,e)
      }
    }
    // A turned profile with optional taper. Used for columns, fruit and crags.
    function drum(x,y,z,r,h,c,top=r,e=0,n=10,depth=1,dx=0){
      const p=(i,t)=>[x+t*dx+cos(i*tau/n)*(t?top:r),y+t*h,z+depth*sin(i*tau/n)*(t?top:r)]
      for(let i=0;i<n;i++){
        face(p(i,0),p(i+1,0),p(i+1,1),p(i,1),c,e)
        if(top) face(p(i,1),p(i+1,1),[x+dx,y+h,z],null,c,e)
      }
    }
    function ring(x,y,z,r,w,c,e,n=64){
      const p=(i,t)=>[x+cos(i*tau/n)*t,y+sin(i*tau/n)*t,z]
      for(let i=0;i<n;i++) face(p(i,r),p(i+1,r),p(i+1,r-w),p(i,r-w),c,e)
    }
    function lamp(x,y,z,s){
      drum(x,y-s*.47,z,s*.42,s*.94,fire,s*.42,1)
      for(const j of sides) drum(x,y+j*s*.53-s*.07,z,s*.34,s*.14,gold)
      drum(x,y-s*1.2,z,s*.045,s*.65,red)
      push(lights,[x,y,z],fire,1,s)
    }
    function pine(x,y,z,s){
      drum(x,y,z,.36*s,4*s,wood,.16*s,0,7,1,.5*s)
      for(let i=0;i<5;i++){
        const a=x+(i%2?-1:.9)*s*(1-i*.18), b=y+s*(1.7+i*.64)
        drum(a,b,z,2.15*s-i*.27*s,1.2*s,[0x124248,0x1a5551,0x296153,0x387960,0x589569][i],.48*s,0,9,.8)
      }
    }
    // Each hip is a curved trapezoid. Raised edges follow the same profile.
    function roof(x,y,z,w,d,h,detail=false){
      for(const sign of sides) for(const end of [false,true]){
        function p(u,t,offset=0){
          const a=u*((end?d:w)*(1-t)+(end?0:w-d)*t)
          const b=sign*(end?w-d*t:d*(1-t))
          return [x+(end?b:a), y+h*(.22*t+.78*t*t+.23*u**4*(1-t)**3)+offset,z+(end?a:b)]
        }
        const count=detail?32:12
        for(let i=0;i<count;i++){
          const a=i*2/count-1,b=(i+1)*2/count-1
          for(let j=0;j<5;j++){
            const t=j/5,l=(j+1)/5
            face(p(a,t),p(b,t),p(b,l),p(a,l),i%2?tile:jade)
            if(i===0||i===count-1||detail){
              const u=i===count-1?b:a
              face(p(u,t),p(u,l),p(u,l,.055*h),p(u,t,.055*h),Math.abs(u)===1?gold:0x47878b)
            }
          }
          face(p(a,0),p(b,0),p(b,0,-.09*h),p(a,0,-.09*h),gold)
          face(p(a,0,-.09*h),p(b,0,-.09*h),[x,y-.12*h,z],null,wood)
        }
      }
      box(x,y+h,z,(w-d)*2+.42*h,.17*h,.23*h,gold)
      for(const s of sides) drum(x+s*(w-d+.14*h),y+h,z,.11*h,.45*h,gold,0)
    }
    function hall(x,y,z,w,levels){
      for(let i=0;i<levels;i++){
        const h=w*.52
        box(x,y+.49*h,z,1.35*w,h,.94*w,wood)
        for(const s of sides){
          box(x,y+h*.52,z+s*w*.477,1.25*w,h*.64,.025*w,0xffb153,.84)
          for(let k=-5;k<=5;k++) box(x+k*w*.125,y+h*.5,z+s*w*.5,w*.033,h,w*.06,red)
          box(x,y+h*.64,z+s*w*.51,1.3*w,.042*w,.05*w,wood)
          lamp(x+s*w*.79,y+h*.69,z+.49*w,.105*w)
        }
        roof(x,y+h,z,w,.72*w,w*.31)
        y+=h+w*.24
        w*=.78
      }
    }
    if(view==='walker'){
      for(const side of sides){
        box(side*.2,.36,0,.31,.58,.35,ink)
        drum(side*.51,.84,0,.2,.68,paper,.16,.35)
        drum(side*.51,.87,0,.21,.11,gold)
      }
      drum(0,.61,0,.55,1.04,0x398d99,.37,.42)
      drum(0,1.08,0,.51,.17,red,.5,.5)
      drum(0,1.62,0,.32,.57,0xffc98b,.34,.5)
      drum(0,2,0,.4,.33,ink,.29)
      drum(0,2.31,0,.15,.27,ink,.2)
      drum(0,2.31,0,.19,.08,gold,.18,1)
      for(const side of sides) box(side*.13,1.9,.32,.07,.08,.05,ink)
      return [new Float32Array(mesh)]
    }
    for(let i=0;i<75;i++){
      const a=i*2.4,r=64+random()*63,x=r*sin(a),z=r*cos(a)
      const h=(12+random()*43)*(.42+.58*Math.min(1,Math.abs(x)/36))
      const w=6+random()*13
      drum(x,0,z,w,h,0x387083,w*.29,0,7,.84,w*.36)
      drum(x+w*.36,h,z,w*.29,w*.25,0x568393,0,0,7,.84,w*.12)
    }
    if(view==='court'){
      drum(1,-8,0,8,7.9,0x3c5865,11,0,12,.8)
      box(1,-.49,0,24,1,16,0x596476)
      for(let i=-5;i<=6;i++)for(let j=-4;j<4;j++)
        box(2*i,.02,j*2+1,1.97,.06,1.97,random()<.55?stone:0x92aaa9)
      for(const x of [-8,0,9]) hall(x,0,-10,4.3,x===0?3:1)
      // Keep the near crowns below the bridge in the pitched court view.
      for(const x of [-14,14]) for(const z of [-8,-5,9,12]) pine(x,-1,z,1+random()*.5)
      for(let i=0;i<14;i++)box(-11-i*.52,0,0,.49,.18,3.6,wood)
      for(const side of sides){
        box(-14.3,.72,side*1.82,7,.14,.15,gold)
        for(const x of [-17.4,-14.3,-11.2]){
          drum(x,0,side*1.82,.14,1,red)
          lamp(x,1.35,side*1.82,.5)
        }
        for(const x of [-10,11]) lamp(x,2,side*7,.9)
      }
      for(const [action,x,z] of stations){
        if(action==='Field')continue
        drum(x,.06,z,1.46,.05,gold,1.46,.6,24)
        drum(x,.12,z,1.33,.04,jade,1.33,0,24)
        box(x,.64,z-1.6,2.5,1,1,wood)
        box(x,1.19,z-1.6,2.8,.13,1.12,gold)
        for(const s of sides) lamp(x+s,1.61,z-1.6,.51)
      }
      for(let i=0;i<3;i++)ring(-16,1.5,-1,1.25+i*.16,.07,gold,1)
      for(let i=0;i<5;i++)hall(-24+i*11,0,-25,5,2)
    }else if(view==='lake'){
      for(const [x,y,z,w,l] of [[0,4,0,11,3],[-19,8,4,5,2],[19,8,4,5,2],[-10,3,6,3,1],[10,3,6,3,1]]){
        drum(x,0,z,w*1.14,y,0x37495a,.78*w,0,9,.82)
        box(x,y,z,1.57*w,.66,1.2*w,stone)
        hall(x,y+.3,z,w,l)
      }
      for(const r of [15,15.6,17]) ring(0,15,-10,r,r===15?.47:.12,gold,1,128)
      for(let i=0;i<48;i++){
        const a=i*tau/48,x=16.3*cos(a),y=15+16.3*sin(a)
        box(x,y,-10,.39,i%4?.4:1,.38,paper,1)
      }
      for(const s of sides){
        for(let i=0;i<7;i++) pine(s*(7+i*3),i<3?2:0,3+random()*4,.66+random()*.6)
        for(let i=0;i<5;i++){
          const z=13+i*5,x=s*(12+i*1.55)
          drum(x,0,z,.66,1.8,jade)
          lamp(x,2.4,z,1.1)
        }
      }
    }else{
      box(0,-.32,0,40,.6,36,0x455865)
      for(let i=-8;i<=8;i++)for(let j=-7;j<=7;j++)
        box(i*2.32,0,j*2.36,2.29,.08,2.33,random()<.6?stone:0x95a5a8)
      for(const s of sides){
        for(const z of [-12,-7,1,8,14]) pine(s*((view==='exhibit'?20:14)+random()*4),0,z,1+random())
        for(const z of [-15,15]) hall(s*12,0,z,5,2)
        hall(0,0,s*32,8,3)
      }
      if(view==='gate'){
        for(let i=0;i<4;i++) box(0,.14+i*.28,0,18-i*.8,.28,12-i,stone)
        for(const s of sides){
          for(const t of sides){
            const x=s*6.3,z=t*3.3
            drum(x,1,z,.55,5.9,red)
            for(const y of [1.4,1.8,6.1,6.45]) drum(x,y,z,.62,.17,gold)
            box(x,6.65,z,2.2,.48,1.8,wood)
            lamp(s*7.68,5.92,t*4.32,1.26)
            if(!facade){
              box(s*5.1,3.93,t*3.25,3.32,5.6,.58,red)
              box(s*5,3.87,t*3.57,1.8,4,.18,wood)
              for(let i=-2;i<=2;i++)box(s*5+i*.32,3.87,t*3.7,.052,3.8,.09,gold)
              box(s*3.74,3.95,t*3.64,.22,4.66,.12,gold)
            }
          }
          box(0,6.78,s*3.58,15,.8,1,wood)
          box(0,6.56,s*4.11,15,.11,.08,gold)
          if(!facade){
            box(0,6.5,s*4.28,4.8,1.32,.26,gold)
            box(0,6.5,s*4.45,4.62,1.16,.16,ink)
            ring(0,6.5,s*4.56,.5,.12,gold,.6)
            box(0,6.5,s*4.56,.33,.33,.08,gold,.6)
          }
          for(let i=0;i<3;i++){
            const z=7+i*3.6
            box(s*5,.5,z,.68,1,.68,jade)
            lamp(s*5,1.48,z,.84)
          }
          box(s*3,.052,11,.09,.02,12,gold)
        }
        roof(0,7.28,0,9,5.3,2.14,true)
        box(0,8.88,0,11,1.66,4.1,red)
        for(let i=-8;i<=8;i++)box(i*.62,9.18,0,.36,.7,4.2,fire,.67)
        roof(0,9.8,0,7.2,3.68,2.16,true)
      }else{
        stalls.forEach(([x,z],id)=>market(x,z,id))
      }
    }
    function market(x,z,id){
      box(x,.13,z,6.86,.18,5.9,ink)
      box(x,.24,z,6.66,.05,5.7,x===0?gold:stone)
      box(x,.285,z,6.54,.05,5.58,0x465261)
      const cedar=0xcb8549
      if(id===1){
        box(x,1.46,z,3.2,2.3,3.2,0x545266)
        box(x,1.42,z+1.62,2,1.6,.11,ink)
        for(let i=-1;i<=1;i++)box(x+i*.52,1.18,z+1.73,.42,i===0?1:.56,.15,fire,1)
        push(lights,[x,1.3,z+1.9],fire,1,1.8)
        for(let i=0;i<4;i++){
          const y=2.61+i
          drum(x,y,z,1.72,1,cedar,1.72,0,24)
          drum(x,y+.86,z,1.8,.14,wood,1.8,0,24)
          drum(x,y+.13,z,1.75,.07,gold,1.75,0,24)
          for(const s of sides) box(x+s*1.76,y+.54,z,.28,.19,.76,wood)
        }
        drum(x,6.61,z,1.63,.3,paper,1.28,0,24)
        drum(x,6.91,z,.4,.36,ink)
        return
      }
      box(x,1.63,z,5.32,2,2.5,id===0?wood:ink)
      for(const s of sides){
        box(x,1.62,z+s*1.26,4.98,1.48,.05,id===0?cedar:jade)
        for(let j=-5;j<=5;j++) box(x+j*.44,1.62,z+s*1.31,.07,1.48,.06,wood)
        for(const t of sides)box(x+t*2.48,1.38,z+s*1.16,.31,2.18,.3,wood)
      }
      box(x,2.7,z,6,.24,3,cedar)
      box(x,2.56,z,5.76,.095,2.86,gold)
      if(id===0){
        for(const s of sides)for(const t of sides){
          const a=x+1.72*s,b=z+t*1.5
          for(const h of [-.1,.1])ring(a,1.42,b+h,1.1,.24,ink,0,28)
          for(let i=0;i<28;i++){
            const edge=(k,d)=>[a+1.1*cos(k*tau/28),1.42+1.1*sin(k*tau/28),b+d]
            face(edge(i,-.1),edge(i,.1),edge(i+1,.1),edge(i+1,-.1),ink)
          }
          box(a,1.42,b,.12,1.86,.15,wood)
          box(a,1.42,b,1.86,.12,.15,wood)
          ring(a,1.42,b+t*.12,.32,.32,gold,.24)
        }
        for(let i=-1;i<=1;i++)for(let j=-2;j<=2;j++){
          const c=[0xf05c45,0xff9a22,0x9bb932][i+1],a=x+j,b=z+i*.94
          drum(a,2.82,b,.24,.39,c,.45)
          drum(a,3.21,b,.45,.39,c,.21)
          drum(a,3.58,b,.035,.18,wood)
          drum(a+.13,3.68,b,.18,.09,jade,0,0,6,.6,.17)
        }
      }else{
        for(let i=-1;i<=1;i++){
          const a=x+i*1.83,c=[0xe64b29,0xf8ad19,0x91ac37][i+1]
          box(a,3.24,z,1.69,.84,2.58,jade)
          box(a,3.64,z,1.74,.09,2.64,gold)
          box(a,3.73,z,1.56,.12,2.46,c)
          drum(a,3.79,z,.76,.53,c,.16,0,14,1.54)
          drum(a,4.03,z-.38,.09,.88,paper,.12,0,8,1,.34)
          box(a,3.22,z+1.33,.85,.49,.06,paper)
          box(a,3.22,z+1.38,.33,.21,.04,c)
        }
      }
    }
    return [new Float32Array(mesh), new Float32Array(lights)]
  }

  window.makeScene=function(canvas){
    const gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true})
    if(!gl) throw Error('WebGL unavailable')
    const program=gl.createProgram()
    function compile(type,source){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,source)
      gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program,shader)
      gl.deleteShader(shader)
    }
    compile(gl.VERTEX_SHADER,vertex)
    compile(gl.FRAGMENT_SHADER,fragment)
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const uniform=name=>gl.getUniformLocation(program,name)
    const eye=uniform('eye'),right=uniform('right'),up=uniform('up'),forward=uniform('forward')
    const lens=uniform('lens'),pass=uniform('pass'),night=uniform('night')
    const twilight=uniform('twilight')
    const point=gl.getAttribLocation(program,'point'), pigment=gl.getAttribLocation(program,'pigment')
    gl.enableVertexAttribArray(point)
    gl.enableVertexAttribArray(pigment)
    const buffers=[gl.createBuffer(),gl.createBuffer(),gl.createBuffer(),gl.createBuffer()]
    const walker=uniform('walker'), stride=uniform('stride')
    const counts=[]
    function upload(i,array){
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i])
      gl.bufferData(gl.ARRAY_BUFFER,array,gl.STATIC_DRAW)
      counts[i]=array.length/7
    }
    upload(2,new Float32Array([-1,-1,0,0,0,0,0, 3,-1,0,0,0,0,0, -1,3,0,0,0,0,0]))
    function draw(i,mode){
      gl.uniform1f(pass,mode)
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i])
      gl.vertexAttribPointer(point,3,gl.FLOAT,false,28,0)
      gl.vertexAttribPointer(pigment,4,gl.FLOAT,false,28,12)
      gl.drawArrays(i===1?gl.POINTS:gl.TRIANGLES,0,counts[i])
    }
    let previous
    return function render({view,facade,item,angle,hour,zoom,player,stations}){
      const key=view==='gate'?view+facade:view
      if(previous!==key){
        model(view,facade,stations).forEach((array,i)=>upload(i,array))
        if(view==='court'&&!counts[3])upload(3,model('walker')[0])
        previous=key
      }
      const aspect=canvas.width/canvas.height
      const [x,z]=view==='exhibit'?stalls[item]:view==='court'?[-2,0]:[0,0]
      const [focus,distance,pitch]=view==='court'?[0,32,.84]:view==='gate'?[5.7,23,.103]:view==='lake'?[11.8,55,.12]:[3.14,8,.33]
      const a=angle*PI/180, c=cos(a), s=sin(a), u=sin(pitch), v=cos(pitch)
      const f=view==='court'?Math.min(2.55,aspect*1.65):(view==='exhibit'?1.2:2.25)*Math.min(1,aspect/1.42)*zoom
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.uniform3f(eye,x+s*v*distance,focus+u*distance,z+c*v*distance)
      gl.uniform3f(right,c,0,-s)
      gl.uniform3f(up,-s*u,v,-c*u)
      gl.uniform3f(forward,-s*v,-u,-c*v)
      gl.uniform2f(lens,f/aspect,f)
      gl.uniform1f(night,hour===0?1:0)
      gl.uniform2f(twilight,hour===17.55?1:0,hour===6.42?1:0)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.disable(gl.DEPTH_TEST)
      draw(2,0)
      gl.enable(gl.DEPTH_TEST)
      if(view==='lake')draw(0,-1)
      draw(0,1)
      if(view==='court'){
        gl.uniform4f(walker,player.x,player.z,player.dz,player.dx)
        gl.uniform1f(stride,player.stride)
        draw(3,3)
      }
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE)
      gl.depthMask(false)
      draw(1,2)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR) throw Error('WebGL drawing failed')
      if(view==='court')return (px,pz,height)=>{
        const depth=distance-pz*v-height*u
        return [50+50*(px-x)*f/aspect/depth,50+50*(pz*u-height*v)*f/depth]
      }
    }
  }
})()
