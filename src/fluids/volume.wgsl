// Velocity on positive cell faces, thermal excess in K and two passive tracers.
// p stores kinematic pressure times dt. The exterior exchange layer is at p=0.
struct Settings { source:vec4f, flux:vec4f, openings:vec4f, axis:vec4f }
@group(0) @binding(0) var<uniform> s:Settings;
@group(0) @binding(1) var<storage,read_write> v:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> tracer:array<vec2f>;
@group(0) @binding(3) var<storage,read_write> adv:array<vec4f>;
@group(0) @binding(4) var<storage,read_write> dye:array<vec2f>;
@group(0) @binding(5) var<storage,read_write> p:array<f32>;
@group(0) @binding(6) var<storage,read_write> nextP:array<f32>;
@group(0) @binding(7) var<storage,read_write> rhs:array<f32>;
@group(0) @binding(8) var<storage,read_write> result:array<vec4f>;
const N:i32=GRID_SIZE;
const dt=1./30.;
const h=vec3f(6.,3.2,6.)/f32(N);
const X=vec3i(1,0,0);
const Y=vec3i(0,1,0);
const Z=vec3i(0,0,1);
fn idx(q:vec3i)->i32{
 let c=clamp(q,vec3i(0),vec3i(N-1));
 return c.x+N*(c.z+N*c.y);
}
fn pos(q:vec3i)->vec3f{return (vec3f(q)+.5)*h-vec3f(3,0,3);}
fn outlet(q:vec3i)->bool{
 let a=pos(q);
 return (a.x< -2.72 && (s.openings.x>0. || (s.flux.w>0. && abs(a.z-1.5)<.6 && a.y<2.3))) ||
 (a.z< -2.72 && (s.openings.y>0. || (s.openings.z>0. && abs(a.x+.6)<1.3 && abs(a.y-1.85)<.85))) ||
 (a.y>2.95 && s.openings.w>0.);
}
fn walls(q:vec3i,u:vec3f)->vec3f{return select(u,vec3f(0),q==vec3i(N-1));}
@compute @workgroup_size(4,4,4)
fn transport(@builtin(global_invocation_id) id:vec3u){
 let q=vec3i(id);let i=idx(q);
 let back=clamp(vec3f(q)-v[i].xyz*dt/h,vec3f(0),vec3f(f32(N-1)));
 let f=fract(back);
 var u=vec4f(0);var d=vec2f(0);
 for(var b=0;b<8;b++){
   let corner=vec3i(b&1,(b>>1)&1,(b>>2)&1);
   let w=select(1.-f,f,corner==vec3i(1));
   let j=idx(vec3i(back)+corner);
   u+=v[j]*w.x*w.y*w.z;d+=tracer[j]*w.x*w.y*w.z;
 }
 let decay=select(.992,.76,outlet(q));
 u*=decay; d*=decay;
 let r=pos(q)-s.source.xyz-s.axis.xyz*.52;
 let w=exp(-14.*dot(r,r))*dt;
 u.w+=w*4.*(s.flux.x-u.w);
 d+=s.flux.yz*w;
 let jet=s.source.w*(s.axis.xyz+cross(s.axis.xyz,r)*.8);
 u=vec4f(u.xyz+w*6.*(jet-u.xyz),u.w);
 u.y+=dt*9.81*u.w/(293.+u.w);
 adv[i]=vec4f(walls(q,clamp(u.xyz,vec3f(-12),vec3f(12))),u.w);
 dye[i]=clamp(d,vec2f(0),vec2f(1));
}
@compute @workgroup_size(4,4,4)
fn divergence(@builtin(global_invocation_id) id:vec3u){
 let q=vec3i(id);let i=idx(q);
 let lower=vec3f(adv[idx(q-X)].x,adv[idx(q-Y)].y,adv[idx(q-Z)].z);
 rhs[i]=dot((adv[i].xyz-select(lower,vec3f(0),q==vec3i(0)))/h,vec3f(1));
}
@compute @workgroup_size(4,4,4)
fn jacobi(@builtin(global_invocation_id) id:vec3u){
 let q=vec3i(id);let i=idx(q);
 let w=vec3f(1)/(h*h);
 let near=vec3f(p[idx(q-X)]+p[idx(q+X)],p[idx(q-Y)]+p[idx(q+Y)],p[idx(q-Z)]+p[idx(q+Z)]);
 nextP[i]=select((dot(near,w)-rhs[i])/(2.*dot(w,vec3f(1))),0.,outlet(q));
}
@compute @workgroup_size(4,4,4)
fn project(@builtin(global_invocation_id) id:vec3u){
 let q=vec3i(id);let i=idx(q);
 let gradient=(vec3f(p[idx(q+X)],p[idx(q+Y)],p[idx(q+Z)])-p[i])/h;
 v[i]=vec4f(walls(q,adv[i].xyz-gradient),adv[i].w);
 tracer[i]=dye[i];
}
@compute @workgroup_size(4,4,4)
fn reduce(@builtin(global_invocation_id) id:vec3u){
 let q=vec3i(id);let width=N/16;
 let dst=3*(q.x+16*(q.z+16*q.y));
 var a=vec4f(0);var b=vec4f(0);var mass=vec4f(0);
 for(var j=0;j<width*width*width;j++){
   let cell=q*width+vec3i(j%width,j/(width*width),(j/width)%width);
   let k=idx(cell);
   let inner=select(0.,1.,outlet(cell));
   let outer=select(vec3f(0),vec3f(1),vec3<bool>(outlet(cell+X),outlet(cell+Y),outlet(cell+Z)));
   let speed=(outer-inner)*v[k].xyz;
   let area=1.2*h.yzx*h.zxy;
   mass+=vec4f(dot(max(speed,vec3f(0)),area),dot(max(-speed,vec3f(0)),area),dot(speed*speed,area),0.);
   a+=v[k];b+=vec4f(tracer[k],p[k]*1.2/dt,0.);
 }
 let count=f32(width*width*width);
 result[dst]=a/count;result[dst+1]=b/count;result[dst+2]=mass;
}
