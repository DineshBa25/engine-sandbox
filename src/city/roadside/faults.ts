export const faults={
  cooling:{
    report:"Overheating",
    waiting:"Steam all over the windshield! Patrol's on the way.",
    issue:"The radiator hose came loose. Pass me that clamp from the kit?",
    action:"Pass hose clamp",
    wait:"Stay by the curb. We'll need the hose clamp once the patrol gets here.",
    progress:"Checking the new clamp for leaks.",
    helped:"Perfect fit! Five seconds for a pressure check, then we can clear the lane.",
    cleared:"It's holding pressure. Thanks for checking on us.",
    thanks:"I've been shaking since the temperature light came on.",
  },
  battery:{
    report:"Flat battery",
    waiting:"Just a click when I turn the key. I called for a jump.",
    issue:"The battery's flat. Could you switch on that jump pack?",
    action:"Start jump pack",
    wait:"I think I left the lights on overnight. The patrol carries a jump pack.",
    progress:"Checking the alternator output.",
    helped:"There we go! Let me check the voltage before we unhook the pack.",
    cleared:"Charging at 14 volts. I'll let it run for a while.",
    thanks:"I was going to grab one before my car decided not to start.",
  },
};
export type Fault=keyof typeof faults;
