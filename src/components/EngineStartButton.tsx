import { TouchButton } from "../controls/TouchButton";

type EngineStartButtonProps = {
  id?: string;
};

export default function EngineStartButton({ id = "engineStart" }: EngineStartButtonProps) {
  return (
    <TouchButton id={id} className="engine-button" data-value="OFF" aria-label="Start engine from panel">
      <span className="engine-button__ring"></span>
      <span className="engine-button__label">
        ENGINE
        <span>START</span>
        STOP
      </span>
    </TouchButton>
  );
}
