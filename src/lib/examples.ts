import type { Feedback, InterviewPlan, Transcript } from "./domain";
export const scenarios = [
  {
    id: "technology",
    name: "Desarrollo web",
    role: "Frontend junior",
    skills: ["React", "TypeScript", "Comunicación"],
    description:
      "Buscamos una persona frontend junior para construir interfaces accesibles con React y TypeScript. Colaborará con diseño, explicará decisiones técnicas y participará en revisiones de código. Se valora el uso de Git, HTML semántico y pruebas de componentes.",
  },
  {
    id: "sales",
    name: "Ventas",
    role: "Asesor de ventas",
    skills: ["Escucha activa", "Negociación", "Atención al cliente"],
    description:
      "Buscamos un asesor de ventas que identifique las necesidades de cada cliente, explique las características de los productos y gestione objeciones con claridad. El puesto requiere escucha activa, organización y seguimiento de oportunidades comerciales.",
  },
  {
    id: "administration",
    name: "Administración",
    role: "Asistente administrativo",
    skills: ["Organización", "Comunicación", "Resolución de problemas"],
    description:
      "Buscamos una persona para coordinar agendas, organizar documentos y dar seguimiento a solicitudes internas. Debe priorizar tareas, comunicarse con diferentes equipos y verificar la calidad de la información antes de preparar reportes.",
  },
];
export const examplePlan: InterviewPlan = {
  title: "Frontend junior",
  competencies: [
    "Resolución de problemas",
    "Comunicación",
    "Trabajo en equipo",
  ],
  questions: [
    "Imagina que una página carga lentamente. ¿Cómo investigarías el problema?",
    "¿Cómo explicarías tus hallazgos a una persona sin conocimientos técnicos?",
    "¿Qué harías si el equipo propone una solución distinta?",
  ],
};
export const exampleTranscript: Transcript = [
  { role: "interviewer", text: examplePlan.questions[0] },
  {
    role: "user",
    text: "Primero mediría la carga con las herramientas del navegador. Revisaría el tamaño de las imágenes y las solicitudes de red para identificar el recurso más lento.",
  },
  {
    role: "interviewer",
    text: "¿Cómo comprobarías que el cambio realmente mejora la experiencia?",
  },
  {
    role: "user",
    text: "Compararía la carga antes y después, usando las mismas condiciones de conexión. También probaría la página en un teléfono.",
  },
  { role: "interviewer", text: examplePlan.questions[1] },
  {
    role: "user",
    text: "Le diría que encontramos imágenes demasiado grandes y que vamos a reducir su peso para que la página abra más rápido.",
  },
];
export const exampleFeedback: Feedback = {
  summary:
    "Tus respuestas muestran un proceso ordenado para investigar y comprobar una mejora. El siguiente paso es explicar cómo coordinarías esa propuesta con el equipo. Este resultado es un ejemplo escrito previamente, no una evaluación de tu perfil.",
  observations: [
    {
      competency: "Resolución de problemas",
      status: "strength",
      evidence:
        "Compararía la carga antes y después, usando las mismas condiciones de conexión.",
      recommendation:
        "Conserva esa estructura: medir, formular una hipótesis y verificar el cambio.",
      exercise:
        "Explica en un minuto cómo investigarías un formulario que falla de manera intermitente.",
    },
    {
      competency: "Comunicación",
      status: "practice",
      evidence: "Le diría que encontramos imágenes demasiado grandes",
      recommendation:
        "Conecta la solución con una consecuencia observable para el usuario y confirma que la otra persona entendió.",
      exercise:
        "Reformula la explicación incluyendo cómo comprobarías el resultado con quien reportó el problema.",
    },
    {
      competency: "Trabajo en equipo",
      status: "insufficient",
      evidence: "",
      recommendation:
        "Todavía no hay una respuesta sobre coordinación con otras personas.",
      exercise:
        "En un caso ficticio, describe cómo compararías dos propuestas distintas sin bloquear al equipo.",
    },
  ],
};
