import { useMemo, useState } from 'react';
import {
  Activity, ArrowDown, ArrowLeftRight, CheckCircle2, CircleGauge,
  Droplets, Gauge, Pause, Play, RotateCcw, Thermometer, Waves
} from 'lucide-react';

type ComponentId = 'tank' | 'suction' | 'pump' | 'relief' | 'valve' | 'cylinder' | 'returnFilter' | 'cooler';
type Operation = 'idle' | 'boom' | 'arm' | 'bucket';
type Direction = 'extend' | 'retract';

type CircuitComponent = {
  id: ComponentId;
  name: string;
  role: string;
  location: string;
  function: string;
  principle: string;
  inspection: string;
  warning?: string;
};

const components: CircuitComponent[] = [
  { id: 'tank', name: 'Depósito hidráulico', role: 'Almacenamiento del fluido', location: 'Superestructura, compartimiento hidráulico', function: 'Almacena el aceite y recibe el fluido de retorno. También ayuda a separar aire y disipar parte del calor.', principle: 'El aceite aspirado por la bomba procede del depósito; el retorno vuelve a él después de atravesar los elementos de acondicionamiento.', inspection: 'Comprobar nivel por el método indicado, estado del respiradero, limpieza y presencia de espuma o contaminación.' },
  { id: 'suction', name: 'Filtro de succión / colador', role: 'Protección de la aspiración', location: 'Entre el depósito y la entrada de la bomba, cuando el diseño lo incorpora', function: 'Limita el ingreso de partículas grandes a la bomba. No todos los equipos utilizan un filtro fino en esta ubicación.', principle: 'El fluido atraviesa un elemento de retención antes de llegar a la bomba; una restricción excesiva puede favorecer la cavitación.', inspection: 'Revisar restricción y condición conforme al diseño. No asumir que todos los equipos incorporan la misma configuración.' },
  { id: 'pump', name: 'Bomba hidráulica', role: 'Generación de caudal', location: 'Accionada mecánicamente desde el motor', function: 'Suministra caudal al sistema para alimentar las funciones hidráulicas.', principle: 'Convierte energía mecánica en energía hidráulica. La presión se desarrolla cuando el caudal encuentra resistencia; no es un valor fijo producido por la bomba.', inspection: 'Observar ruido, vibración, fugas y temperatura. Las mediciones de presión y caudal requieren puntos de prueba y procedimientos autorizados.' },
  { id: 'relief', name: 'Válvula limitadora de presión', role: 'Protección contra sobrepresión', location: 'Derivación entre la línea de presión y el retorno, según arquitectura del circuito', function: 'Limita la presión máxima desviando fluido hacia el retorno cuando se alcanza su condición de regulación.', principle: 'Permanece cerrada durante el funcionamiento normal y abre al alcanzar su ajuste. La configuración real puede variar según el sistema.', inspection: 'No ajustar sin especificación, instrumental calibrado y procedimiento técnico. Una descarga prolongada puede generar calor.' },
  { id: 'valve', name: 'Válvula distribuidora principal', role: 'Control direccional', location: 'Banco o bloque de válvulas', function: 'Dirige el caudal hacia una cámara del cilindro y permite el retorno desde la cámara opuesta.', principle: 'El desplazamiento del carrete modifica las conexiones P, T, A y B. La posición neutra y el tipo de centro dependen del diseño.', inspection: 'Evaluar respuesta, fugas, calentamiento y funcionamiento de mandos; no inferir la configuración interna sin el esquema del equipo.' },
  { id: 'cylinder', name: 'Cilindro de doble efecto', role: 'Actuador lineal', location: 'Cilindro de pluma, brazo o cucharón según la función seleccionada', function: 'Transforma energía hidráulica en fuerza y desplazamiento lineal para mover el implemento.', principle: 'El aceite presurizado actúa sobre una de las cámaras del pistón mientras el fluido de la cámara opuesta retorna. La fuerza depende de presión y área efectiva.', inspection: 'Buscar fugas externas, daños en el vástago, holguras y deriva. Nunca acercarse a una carga sostenida solo por presión hidráulica.' },
  { id: 'returnFilter', name: 'Filtro de retorno', role: 'Control de contaminación', location: 'En la línea de retorno, si la arquitectura lo incorpora', function: 'Retiene partículas transportadas por el aceite antes de que vuelva al depósito.', principle: 'El fluido atraviesa el medio filtrante; el indicador de restricción, si existe, ayuda a evaluar su condición.', inspection: 'Revisar indicador, fugas y elemento filtrante según intervalo y especificación del equipo.' },
  { id: 'cooler', name: 'Enfriador de aceite', role: 'Control térmico', location: 'Circuito de acondicionamiento del retorno', function: 'Transfiere calor desde el aceite hacia el medio de enfriamiento.', principle: 'El intercambio térmico ayuda a mantener la temperatura de operación dentro del rango definido por el fabricante.', inspection: 'Revisar limpieza externa, obstrucciones, fugas y condición del sistema de refrigeración.' }
];

const operationNames: Record<Operation, string> = {
  idle: 'Reposo / posición neutra',
  boom: 'Accionamiento de pluma',
  arm: 'Accionamiento de brazo',
  bucket: 'Accionamiento de cucharón'
};

const actuatorNames: Record<Exclude<Operation, 'idle'>, string> = {
  boom: 'Cilindro de pluma',
  arm: 'Cilindro de brazo',
  bucket: 'Cilindro de cucharón'
};

export default function HydraulicCircuit() {
  const [selected, setSelected] = useState<ComponentId>('pump');
  const [operation, setOperation] = useState<Operation>('boom');
  const [direction, setDirection] = useState<Direction>('extend');
  const [running, setRunning] = useState(true);

  const active = components.find((component) => component.id === selected) ?? components[0];
  const isMoving = running && operation !== 'idle';
  const operationLabel = operation === 'idle'
    ? 'Circuito en reposo'
    : direction === 'extend'
      ? 'Extensión del actuador'
      : 'Retracción del actuador';

  const selectedActuator = useMemo(
    () => operation === 'idle' ? 'Sin actuador seleccionado' : actuatorNames[operation],
    [operation]
  );

  const chooseOperation = (next: Operation) => {
    setOperation(next);
    setSelected(next === 'idle' ? 'valve' : 'cylinder');
    setRunning(next !== 'idle');
  };

  const reset = () => {
    setOperation('idle');
    setDirection('extend');
    setSelected('pump');
    setRunning(false);
  };

  return (
    <div className="hydraulic-page">
      <section className="hydraulic-intro">
        <div>
          <span className="eyebrow">LABORATORIO DE SISTEMAS OLEOHIDRÁULICOS</span>
          <h2>Comprende el recorrido del aceite</h2>
          <p>Esquema educativo simplificado de un circuito de trabajo con bomba, protección de presión, válvula distribuidora y cilindro de doble efecto. Selecciona cada elemento para revisar su función y los puntos básicos de inspección.</p>
        </div>
        <div className="circuit-status"><span className={isMoving ? 'live-dot' : 'paused-dot'} />{isMoving ? 'FLUJO ILUSTRATIVO ACTIVO' : 'FLUJO EN PAUSA'}</div>
      </section>

      <section className="circuit-control-panel">
        <div className="circuit-control-group">
          <label htmlFor="hydraulic-operation">FUNCIÓN DE LA EXCAVADORA</label>
          <select id="hydraulic-operation" value={operation} onChange={(event) => chooseOperation(event.target.value as Operation)}>
            <option value="idle">Reposo / neutro</option>
            <option value="boom">Pluma</option>
            <option value="arm">Brazo</option>
            <option value="bucket">Cucharón</option>
          </select>
        </div>
        <div className="circuit-control-group">
          <label>DIRECCIÓN DEL MOVIMIENTO</label>
          <div className="circuit-toggle">
            <button type="button" className={direction === 'extend' ? 'selected' : ''} disabled={operation === 'idle'} onClick={() => { setDirection('extend'); setRunning(true); }}>
              <ArrowDown size={15} /> Extender
            </button>
            <button type="button" className={direction === 'retract' ? 'selected' : ''} disabled={operation === 'idle'} onClick={() => { setDirection('retract'); setRunning(true); }}>
              <ArrowLeftRight size={15} /> Retraer
            </button>
          </div>
        </div>
        <div className="circuit-actions">
          <button type="button" className="tool-btn" onClick={() => setRunning((value) => !value)} disabled={operation === 'idle'}>
            {running ? <Pause size={15} /> : <Play size={15} />}{running ? 'Pausar flujo' : 'Reanudar flujo'}
          </button>
          <button type="button" className="tool-btn" onClick={reset}><RotateCcw size={15} /> Reiniciar</button>
        </div>
      </section>

      <section className="circuit-layout">
        <div className="circuit-board">
          <div className="circuit-board-head">
            <b>ESQUEMA FUNCIONAL DEL CIRCUITO</b>
            <span>REPRESENTACIÓN CONCEPTUAL · NO A ESCALA</span>
          </div>
          <div className="circuit-svg-wrap circuit-image-wrap">
            <div className="circuit-image-stage">
              <img
                className="circuit-reference-image"
                src={`${import.meta.env.BASE_URL}circuito-simbologia.png`}
                alt="Diagrama de circuito hidráulico completo con simbología normalizada ISO 1219 y tabla de componentes."
              />
              <svg
                className={isMoving ? 'circuit-flow-overlay flow-on' : 'circuit-flow-overlay'}
                viewBox="0 0 1536 1024"
                preserveAspectRatio="xMidYMid meet"
                role="img"
                aria-label="Animación ilustrativa del recorrido del fluido sobre el diagrama hidráulico"
              >
                <defs>
                  <filter id="flow-glow"><feGaussianBlur stdDeviation="2.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                </defs>
                {/* Alimentación desde la bomba hasta la entrada P de la válvula distribuidora. */}
                <path className="flow-route flow-pressure-route" d="M220 730 V500 H380 V665 H690 V540 V455" />
                {/* Puerto A: alimentación de la cámara de fondo del cilindro. */}
                <path className={isMoving && direction === 'extend' ? 'flow-route flow-pressure-route route-active' : 'flow-route flow-pressure-route'} d="M670 455 V355 V290 H640 V230" />
                {/* Puerto B: alimentación de la cámara del lado del vástago. */}
                <path className={isMoving && direction === 'retract' ? 'flow-route flow-pressure-route route-active' : 'flow-route flow-pressure-route'} d="M800 455 V355 V230" />
                {/* Retorno desde T hacia filtro, enfriador y depósito. */}
                <path className="flow-route flow-return-route" d="M735 540 V660 H980 V880 H650 H450 V930 H420" />
                <g className="flow-particles">
                  <circle r="3.5"><animateMotion dur="5s" repeatCount="indefinite" path="M220 730 V500 H380 V665 H690 V540 V455"/></circle>
                  <circle r="3"><animateMotion dur="3.5s" repeatCount="indefinite" path={direction === 'extend' ? "M670 455 V355 V290 H640 V230" : "M800 455 V355 V230"}/></circle>
                  <circle r="7"><animateMotion dur="5.5s" repeatCount="indefinite" path="M735 540 V660 H980 V880 H650 H450 V930 H420"/></circle>
                </g>
              </svg>
            </div>
          </div>
          <div className="circuit-legend">
            <span><i className="legend-pressure" /> Presión / alimentación</span>
            <span><i className="legend-return" /> Retorno / descarga</span>
            <span><i className="legend-suction" /> Aspiración</span>
            <span>Selecciona los símbolos para consultar su ficha.</span>
          </div>
        </div>

        <aside className="circuit-detail">
          <span className="eyebrow">FICHA DEL COMPONENTE</span>
          <span className="system-pill">SISTEMA HIDRÁULICO</span>
          <h3>{active.name}</h3>
          <b>{active.role}</b>
          <div className="hydraulic-detail-section"><small>UBICACIÓN REFERENCIAL</small><p>{active.location}</p></div>
          <div className="hydraulic-detail-section"><small>FUNCIÓN</small><p>{active.function}</p></div>
          <div className="hydraulic-detail-section"><small>PRINCIPIO DE FUNCIONAMIENTO</small><p>{active.principle}</p></div>
          <div className="hydraulic-detail-section"><small>INSPECCIÓN GENERAL</small><p>{active.inspection}</p></div>
          {active.warning && <div className="circuit-tip"><Activity size={16} /><span>{active.warning}</span></div>}
          <div className="circuit-tip"><CheckCircle2 size={16} /><span>Contenido educativo general. La disposición real de filtros, válvulas y líneas depende del diseño de cada máquina.</span></div>
        </aside>
      </section>

      <section className="circuit-state-panel">
        <div><span className="eyebrow">ESTADO DIDÁCTICO</span><h3>{operationNames[operation]}</h3><p>{operationLabel}. {operation === 'idle' ? 'No se representa movimiento del actuador.' : 'El esquema muestra una ruta conceptual de alimentación y retorno para el actuador seleccionado.'}</p></div>
        <div className="circuit-state-readouts">
          <div><Waves size={18} /><span><small>CAUDAL</small><b>{isMoving ? 'Circulación ilustrada' : 'Sin movimiento mostrado'}</b></span></div>
          <div><Gauge size={18} /><span><small>PRESIÓN</small><b>Depende de la carga</b></span></div>
          <div><Thermometer size={18} /><span><small>TEMPERATURA</small><b>Variable a monitorear</b></span></div>
        </div>
        <div className="circuit-actuator-chip"><CircleGauge size={17} /><span><small>ACTUADOR EN ESTUDIO</small><b>{selectedActuator}</b></span></div>
      </section>

      <section className="circuit-learning-grid">
        <article className="circuit-learning-card">
          <span className="eyebrow">LECTURA DEL CIRCUITO</span>
          <h3>¿Cómo seguir el recorrido?</h3>
          <ol>
            <li>El depósito entrega aceite a la entrada de la bomba.</li>
            <li>La bomba suministra caudal hacia el circuito de presión.</li>
            <li>La válvula distribuidora dirige el flujo hacia una cámara del cilindro.</li>
            <li>El aceite de la cámara opuesta retorna por la válvula hacia el circuito de retorno.</li>
            <li>El fluido pasa por los elementos de acondicionamiento representados y vuelve al depósito.</li>
          </ol>
        </article>
        <article className="circuit-learning-card">
          <span className="eyebrow">CONCEPTOS CLAVE</span>
          <h3>Presión, caudal y temperatura</h3>
          <p><b>Presión:</b> se relaciona con la resistencia o carga que encuentra el fluido.</p>
          <p><b>Caudal:</b> influye en la velocidad de desplazamiento del actuador.</p>
          <p><b>Temperatura:</b> puede aumentar por pérdidas, restricciones o funcionamiento prolongado en condiciones inadecuadas.</p>
          <p className="hydraulic-caution">Los valores de operación no se muestran como cifras porque deben obtenerse del esquema y de las especificaciones del equipo real.</p>
        </article>
      </section>

      <div className="circuit-safety-note"><Activity size={17} /><p><b>Seguridad:</b> este esquema no es un plano de servicio ni representa todas las funciones de una excavadora. Antes de inspeccionar o intervenir un circuito real, detener el equipo, aislar energías, descargar la presión residual y asegurar mecánicamente los implementos mediante el procedimiento del fabricante. Nunca buscar fugas con la mano.</p></div>
    </div>
  );
}
