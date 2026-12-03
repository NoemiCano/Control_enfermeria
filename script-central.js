const VELOCIDAD_BARRIDO = 150;   
const ANCHO_HUECO = 15;          

const escenarios = {
  normal:      { fc: 72,  spo2: 98, sistolica: 120, diastolica: 80, temp: 36.6 },
  taquicardia: { fc: 135, spo2: 96, sistolica: 145, diastolica: 92, temp: 37.4 },
  bradicardia: { fc: 42,  spo2: 95, sistolica: 92,  diastolica: 58, temp: 36.3 },
  hipoxia:     { fc: 112, spo2: 85, sistolica: 132, diastolica: 85, temp: 36.8 }
};

const rangos = {
  fc:        { min: 50, max: 100 },
  spo2:      { min: 92, max: 100 },
  sistolica: { min: 90, max: 140 }
};

const pacientes = [
  { habitacion: '201', nombre: 'Carmen Ruiz',   edad: 78, estado: 'normal' },
  { habitacion: '202', nombre: 'José Martín',   edad: 65, estado: 'normal' },
  { habitacion: '203', nombre: 'Lucía Gómez',   edad: 54, estado: 'normal' },
  { habitacion: '204', nombre: 'Antonio Pérez', edad: 82, estado: 'bradicardia' },
  { habitacion: '205', nombre: 'Elena Sanz',    edad: 71, estado: 'normal' },
  { habitacion: '206', nombre: 'Manuel Díaz',   edad: 47, estado: 'normal' }
];

let pacienteActual = pacientes[0];
let fase = 0;                    
let instanteAnterior = null;
let audio = null;

function variacionAleatoria(maximo) {
  return Math.round((Math.random() * 2 - 1) * maximo);
}

function fueraDeRango(valor, rango) {
  return valor < rango.min || valor > rango.max;
}

function alarmasDe(paciente) {
  const c = paciente.constantes;
  return {
    fc: fueraDeRango(c.fc, rangos.fc),
    spo2: fueraDeRango(c.spo2, rangos.spo2),
    pni: fueraDeRango(c.sistolica, rangos.sistolica)
  };
}

function tieneAlguna(alarmas) {
  return alarmas.fc || alarmas.spo2 || alarmas.pni;
}

function iniciarConstantes(paciente) {
  const base = escenarios[paciente.estado];
  paciente.constantes = {
    fc: base.fc,
    spo2: base.spo2,
    sistolica: base.sistolica,
    diastolica: base.diastolica,
    temp: base.temp
  };
}

function actualizarFcYSpo2(paciente) {
  const base = escenarios[paciente.estado];
  paciente.constantes.fc = base.fc + variacionAleatoria(2);
  paciente.constantes.spo2 = Math.min(100, base.spo2 + variacionAleatoria(1));
}

function medirPresion(paciente) {
  const base = escenarios[paciente.estado];
  paciente.constantes.sistolica = base.sistolica + variacionAleatoria(4);
  paciente.constantes.diastolica = base.diastolica + variacionAleatoria(3);
}

function medirTemperatura(paciente) {
  const base = escenarios[paciente.estado];
  paciente.constantes.temp = base.temp + variacionAleatoria(1) / 10;
}

const lista = document.getElementById('listaHabitaciones');
const selector = document.getElementById('selectorPaciente');

function crearTarjeta(paciente) {
  const tarjeta = document.createElement('div');
  tarjeta.classList.add('tarjeta');
  tarjeta.dataset.habitacion = paciente.habitacion;
  tarjeta.innerHTML = `
    <div class="hab">Hab. ${paciente.habitacion}</div>
    <div class="nombre">${paciente.nombre}</div>
    <div class="mini">
      <span class="fc">♥ <span class="mini-fc">--</span></span>
      <span class="spo2">SpO₂ <span class="mini-spo2">--</span></span>
    </div>`;
  lista.appendChild(tarjeta);
}

function crearOpcion(paciente) {
  const opcion = document.createElement('option');
  opcion.value = paciente.habitacion;
  opcion.textContent = `Hab. ${paciente.habitacion} · ${paciente.nombre}`;
  selector.appendChild(opcion);
}

function actualizarLista() {
  pacientes.forEach((paciente) => {
    const tarjeta = lista.querySelector(`[data-habitacion="${paciente.habitacion}"]`);
    const alarmas = alarmasDe(paciente);

    const miniFc = tarjeta.querySelector('.mini-fc');
    const miniSpo2 = tarjeta.querySelector('.mini-spo2');
    miniFc.textContent = paciente.constantes.fc;
    miniSpo2.textContent = paciente.constantes.spo2;
    miniFc.classList.toggle('alarma-valor', alarmas.fc);
    miniSpo2.classList.toggle('alarma-valor', alarmas.spo2);

    tarjeta.classList.toggle('alarma', tieneAlguna(alarmas));
    tarjeta.classList.toggle('seleccionada', paciente === pacienteActual);
  });
  console.log(pacientes);
}

lista.addEventListener('click', (evento) => {
  const tarjeta = evento.target.closest('.tarjeta');
  if (tarjeta !== null) {
    seleccionarPaciente(tarjeta.dataset.habitacion);
  }
});

selector.addEventListener('change', () => {
  seleccionarPaciente(selector.value);
});

function seleccionarPaciente(habitacion) {
  pacienteActual = pacientes.find((p) => p.habitacion === habitacion);
  selector.value = habitacion;
  document.getElementById('datosPaciente').textContent =
    `${pacienteActual.nombre}, ${pacienteActual.edad} años`;

  trazos.forEach(reiniciarTrazo);
  fase = 0;

  marcarEscenarioActivo();
  mostrarMonitor();
  actualizarLista();
}

function mostrarMonitor() {
  const c = pacienteActual.constantes;
  const alarmas = alarmasDe(pacienteActual);

  document.getElementById('valorFc').textContent = c.fc;
  document.getElementById('valorSpo2').textContent = c.spo2;
  document.getElementById('valorPni').textContent = `${c.sistolica}/${c.diastolica}`;
  document.getElementById('valorTemp').textContent = c.temp.toFixed(1);

  document.getElementById('cajaFc').classList.toggle('alarma', alarmas.fc);
  document.getElementById('cajaSpo2').classList.toggle('alarma', alarmas.spo2);
  document.getElementById('cajaPni').classList.toggle('alarma', alarmas.pni);
}

function campana(x, centro, anchura) {
  return Math.exp(-((x - centro) ** 2) / (2 * anchura ** 2));
}

function ondaEcg(f) {
  return 0.15 * campana(f, 0.18, 0.025)    
       - 0.12 * campana(f, 0.36, 0.012)    
       + 1.00 * campana(f, 0.40, 0.015)    
       - 0.25 * campana(f, 0.44, 0.012)    
       + 0.30 * campana(f, 0.65, 0.045);   
}

function ondaPleth(f) {
  return 0.90 * campana(f, 0.55, 0.07)
       + 0.35 * campana(f, 0.72, 0.05);
}

function crearTrazo(idCanvas, color, onda, amplitud) {
  const canvas = document.getElementById(idCanvas);
  const ctx = canvas.getContext('2d');
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  return { canvas, ctx, onda, amplitud, x: 0, yAnterior: null };
}

const trazos = [
  crearTrazo('canvasEcg', '#00ff66', ondaEcg, 90),
  crearTrazo('canvasPleth', '#00e5ff', ondaPleth, 70)
];

function reiniciarTrazo(trazo) {
  trazo.ctx.fillStyle = '#000';
  trazo.ctx.fillRect(0, 0, trazo.canvas.width, trazo.canvas.height);
  trazo.x = 0;
  trazo.yAnterior = null;
}

function dibujarTramo(trazo, dx) {
  const { canvas, ctx } = trazo;
  const xNueva = trazo.x + dx;
  const lineaBase = canvas.height * 0.7;
  const y = lineaBase - trazo.onda(fase) * trazo.amplitud;

  ctx.fillStyle = '#000';
  ctx.fillRect(xNueva, 0, ANCHO_HUECO, canvas.height);

  if (trazo.yAnterior !== null) {
    ctx.beginPath();
    ctx.moveTo(trazo.x, trazo.yAnterior);
    ctx.lineTo(xNueva, y);
    ctx.stroke();
  }

  trazo.x = xNueva;
  trazo.yAnterior = y;

  if (trazo.x >= canvas.width) {
    trazo.x = 0;
    trazo.yAnterior = null;
    ctx.fillRect(0, 0, ANCHO_HUECO, canvas.height);
  }
}

function avanzarFase(segundos) {
  const duracionLatido = 60 / pacienteActual.constantes.fc;
  fase += segundos / duracionLatido;
  if (fase >= 1) {
    fase -= 1;
    nuevoLatido();
  }
}

function nuevoLatido() {
  const corazon = document.getElementById('corazon');
  corazon.classList.add('latido');
  setTimeout(() => corazon.classList.remove('latido'), 120);
  pitido();
}

function pitido() {
  if (audio === null) {
    return;
  }
  const oscilador = audio.createOscillator();
  const volumen = audio.createGain();
  oscilador.frequency.value = 400 + (pacienteActual.constantes.spo2 - 80) * 25;
  volumen.gain.value = 0.08;
  oscilador.connect(volumen);
  volumen.connect(audio.destination);
  oscilador.start();
  oscilador.stop(audio.currentTime + 0.08);
}

document.getElementById('btnSonido').addEventListener('click', (evento) => {
  if (audio === null) {
    audio = new AudioContext();
    evento.target.textContent = '🔊 Sonido';
  } else {
    audio.close();
    audio = null;
    evento.target.textContent = '🔇 Sonido';
  }
});

function marcarEscenarioActivo() {
  document.querySelectorAll('.escenario').forEach((boton) => {
    boton.classList.toggle('activo', boton.dataset.escenario === pacienteActual.estado);
  });
}

document.querySelectorAll('.escenario').forEach((boton) => {
  boton.addEventListener('click', () => {
    pacienteActual.estado = boton.dataset.escenario;
    actualizarFcYSpo2(pacienteActual);
    medirPresion(pacienteActual);
    medirTemperatura(pacienteActual);
    marcarEscenarioActivo();
    mostrarMonitor();
    actualizarLista();
  });
});

function animar(instante) {
  if (instanteAnterior !== null) {
    const segundos = Math.min((instante - instanteAnterior) / 1000, 0.1);
    let pixelesPendientes = segundos * VELOCIDAD_BARRIDO;

    while (pixelesPendientes >= 1) {
      avanzarFase(1 / VELOCIDAD_BARRIDO);
      trazos.forEach((trazo) => dibujarTramo(trazo, 1));
      pixelesPendientes -= 1;
    }
  }
  instanteAnterior = instante;
  requestAnimationFrame(animar);
}

pacientes.forEach((paciente) => {
  iniciarConstantes(paciente);
  crearTarjeta(paciente);
  crearOpcion(paciente);
});

seleccionarPaciente(pacientes[0].habitacion);

setInterval(() => {
  pacientes.forEach(actualizarFcYSpo2);
  mostrarMonitor();
  actualizarLista();
}, 2000);

setInterval(() => {
  pacientes.forEach(medirPresion);
  mostrarMonitor();
  actualizarLista();
}, 15000);

setInterval(() => {
  pacientes.forEach(medirTemperatura);
  mostrarMonitor();
}, 10000);

setTimeout(() => {
  pacientes.find((p) => p.habitacion === '205').estado = 'hipoxia';
}, 20000);

requestAnimationFrame(animar);
