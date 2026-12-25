import { useAssistant, type Look } from '../context';

const LOOKS: [Look, string][] = [
  ['glass', 'Бокал'],
  ['rings', 'Круги на вине'],
  ['type', 'Живой текст'],
];

/** Demo only: three ways to see the voice. Goes away with the pick. */
const LookSwitch = () => {
  const { look, setLook } = useAssistant();

  return (
    <div role="group" aria-label="Вид ассистента" className="variant-switch look-switch print:hidden">
      <span className="variant-label">Вид</span>
      {LOOKS.map(([id, name], i) => (
        <button key={id} type="button" aria-pressed={id === look} onClick={() => setLook(id)}>
          <b>{i + 1}</b>
          <span>{name}</span>
        </button>
      ))}
    </div>
  );
};

export default LookSwitch;
