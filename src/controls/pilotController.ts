import { gameController } from "./gamepad";
import { defaultFlightControls, yokePosition, type FlightOptions } from "./flight";

export type PilotController = ReturnType<typeof pilotController>;

/** Share the manual aircraft mapping and sensitivity with both flight models. */
export function pilotController() {
  const controller=gameController("flight");
  let options=defaultFlightControls;
  const axes={roll:0,pitch:0,yaw:0,brake:0,lever:0,park:false,flaps:0};
  function flight() {
    const frame=controller.poll();
    if (!frame) return;
    const stick=yokePosition((frame.x+1)/2,(frame.y+1)/2,options);
    axes.roll=stick.roll;
    axes.pitch=stick.pitch;
    axes.brake=frame.brake;
    axes.yaw=frame.right-frame.left;
    axes.lever=frame.lever;
    axes.park=frame.park;
    axes.flaps=Number(frame.up)-Number(frame.down);
    return axes;
  }
  return {...controller,flight,configure:(next:FlightOptions)=>{options=next;}};
}
