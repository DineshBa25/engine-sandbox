import { gameController } from "./gamepad";
import { defaultFlightControls, yokeAxes, type FlightOptions } from "./flight";

export type PilotController = ReturnType<typeof pilotController>;

/** Share the manual aircraft mapping and sensitivity with both flight models. */
export function pilotController() {
  let options=defaultFlightControls;
  const controller=gameController("flight",()=>options);
  const axes={roll:0,pitch:0,yaw:0,brake:0,lever:0,park:false,flaps:0,trim:0};
  // A hand on the slider can set idle while the right stick is still
  // deflected. Keep the other axes and buttons live during the handoff.
  let waitForIdleStick=false;
  function takePower() {
    waitForIdleStick=controller.read()==="active";
  }
  function flight() {
    const frame=controller.poll();
    if (!frame) return;
    const stick=yokeAxes(frame.x,frame.y,options,0);
    axes.roll=stick.roll;
    axes.pitch=stick.pitch;
    axes.brake=frame.brake;
    axes.yaw=frame.right-frame.left;
    if(!frame.lever)waitForIdleStick=false;
    axes.lever=waitForIdleStick ? 0:frame.lever;
    axes.park=frame.park;
    axes.trim=frame.trim;
    axes.flaps=Number(frame.up)-Number(frame.down);
    return axes;
  }
  return {...controller,flight,takePower,configure:(next:FlightOptions)=>{options=next;}};
}
