// Follow the player's recent path at a fixed distance, including around corners.
export function storyCompanion(actor,ground,gap=1.55){
  const model=actor.model;
  let trail=[],walked=0,stride=0;
  function reset(x,z,yaw=0){
    const behind=[x-Math.sin(yaw)*gap,z-Math.cos(yaw)*gap,0];
    trail=[behind,[x,z,gap]];
    walked=gap;
    model.position.set(behind[0],ground(behind[0],behind[1]),behind[1]);
    model.rotation.y=yaw;
    actor.pose(stride,false);
  }
  function update(x,z,yaw,dt,riding=false){
    const last=trail.at(-1);
    const step=last?Math.hypot(x-last[0],z-last[1]):Infinity;
    if(step>8)reset(x,z,yaw);
    else if(step>.003){
      walked+=step;
      trail.push([x,z,walked]);
      while(trail.length>2&&trail[1][2]<=walked-gap)trail.shift();
    }
    const [a,b]=trail;
    const fraction=Math.max(0,Math.min(1,(walked-gap-a[2])/(b[2]-a[2])));
    const px=a[0]+(b[0]-a[0])*fraction,pz=a[1]+(b[1]-a[1])*fraction;
    const dx=px-model.position.x,dz=pz-model.position.z;
    const advance=Math.hypot(dx,dz);
    if(advance>.002)model.rotation.y=Math.atan2(dx,dz);
    stride+=advance;
    model.position.set(px,ground(px,pz)+(riding?.24:0),pz);
    if(riding)actor.ride(stride);
    else actor.pose(stride,advance>dt*.08);
  }
  return {reset,update};
}
