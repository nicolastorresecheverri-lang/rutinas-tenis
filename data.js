// Todo el contenido de la app. Copiado de rutinas.md.
// Para cambiar un texto, un tiempo o un ejercicio, edita solo este archivo.
//
// Tipos de paso:
//   "tiempo": tiene cuenta regresiva en segundos ("segundos").
//   "reps":   se hace un número de series y repeticiones.
// "duracion" es el texto que se muestra en pantalla.
//
// Campos que usa el modo guiado (temporizador):
//   "segundos": duración de un paso de tiempo (o de cada serie).
//   "series":   cuántas series tiene el ejercicio (si falta, es 1).
//   "reps":     repeticiones por serie, en los pasos de tipo "reps".
//   "porLado":  true si cada serie se hace una vez por cada lado.
//   "imagen":   id del dibujo animado en imagenes.js (si falta, no se muestra imagen).

const RUTINAS = {
  // Descanso entre series, en segundos. Cámbialo aquí.
  descansoEntreSeriesSegundos: 20,

  aviso:
    "La app da guías generales, no consejo médico. Si un dolor es agudo o dura varios días, consulta a un fisioterapeuta o médico deportivo.",

  secciones: [
    {
      id: "antes",
      boton: "Antes",
      titulo: "Antes del partido",
      subtitulo: "Calentamiento dinámico, unos 10 a 15 minutos",
      notas: [
        "Idea: estirar mientras te mueves. No hacer estiramientos largos quietos antes de jugar."
      ],
      ejercicios: [
        { nombre: "Trote suave", imagen: "trote-suave", tipo: "tiempo", segundos: 180, duracion: "3 min", explicacion: "Ritmo en el que puedes hablar. Sube un poco el pulso." },
        { nombre: "Círculos de brazos", imagen: "circulos-brazos", tipo: "tiempo", segundos: 30, duracion: "30 s", explicacion: "15 s hacia adelante y 15 s hacia atrás. Movimientos amplios y controlados." },
        { nombre: "Rotaciones de tronco", imagen: "rotaciones-tronco", tipo: "tiempo", segundos: 30, duracion: "30 s", explicacion: "Pies fijos, gira el tronco de lado a lado con los brazos sueltos." },
        { nombre: "Balanceo de piernas", imagen: "balanceo-piernas", tipo: "tiempo", segundos: 40, duracion: "40 s", explicacion: "20 s por pierna, adelante y atrás. Apóyate en una reja o pared." },
        { nombre: "Zancadas caminando con giro", imagen: "zancadas-giro", tipo: "tiempo", segundos: 45, duracion: "45 s", explicacion: "Da un paso largo y gira el tronco hacia la pierna de adelante." },
        { nombre: "Gusano (inchworm)", imagen: "gusano", tipo: "tiempo", segundos: 45, duracion: "45 s", explicacion: "De pie, baja las manos al suelo, camina con ellas hasta la plancha y vuelve." },
        { nombre: "Pasos laterales", imagen: "pasos-laterales", tipo: "tiempo", segundos: 45, duracion: "45 s", explicacion: "Pasos cortos y rápidos de lado, en posición baja y atento." },
        { nombre: "Sentadillas", imagen: "sentadillas", tipo: "tiempo", segundos: 30, duracion: "30 s", explicacion: "Espalda recta, baja y sube a ritmo constante." },
        { nombre: "Saltos cortos", imagen: "saltos-cortos", tipo: "tiempo", segundos: 20, duracion: "20 s", explicacion: "Saltitos suaves sobre la punta de los pies." },
        { nombre: "Arranques rápidos", imagen: "arranques-rapidos", tipo: "tiempo", segundos: 40, duracion: "40 s", explicacion: "Sprints de 5 a 10 metros, unas 4 veces." },
        { nombre: "Split steps", imagen: "split-steps", tipo: "tiempo", segundos: 30, duracion: "30 s", explicacion: "El pequeño salto justo antes de que el rival pegue." }
      ],
      listas: [
        {
          titulo: "Después, en la cancha",
          items: [
            "Minitenis",
            "Golpes de fondo",
            "Voleas y remates",
            "Saques de menos a más (el saque es lo que más exige al cuerpo, ábrelo poco a poco)"
          ]
        }
      ],
      avisos: [
        "Si pasas más o menos 30 minutos esperando antes de jugar, repite lo básico (trote suave y pasos laterales)."
      ]
    },

    {
      id: "despues",
      boton: "Después",
      titulo: "Después del partido",
      subtitulo: "Enfriamiento y recuperación",
      notas: [
        "Nota honesta: estirar después de jugar es suave y opcional. Los estudios no demuestran que acelere la recuperación, pero ayuda a recuperar movilidad y a relajarse. Lo que sí está respaldado es seguir moviéndose suave y comer y beber pronto."
      ],
      ejercicios: [
        { nombre: "Trote o caminata suave", imagen: "caminata-suave", tipo: "tiempo", segundos: 300, duracion: "5 min", explicacion: "Baja el pulso poco a poco, mejor en superficie blanda." },
        { nombre: "Respiración profunda", imagen: "respiracion", tipo: "tiempo", segundos: 60, duracion: "1 min", explicacion: "Inhala por la nariz 4 segundos, exhala lento por la boca." },
        { nombre: "Pantorrillas", imagen: "pantorrillas", tipo: "tiempo", segundos: 60, duracion: "1 min", explicacion: "30 s por pierna, empujando contra una pared." },
        { nombre: "Cuádriceps", imagen: "cuadriceps", tipo: "tiempo", segundos: 60, duracion: "1 min", explicacion: "30 s por pierna, talón hacia el glúteo." },
        { nombre: "Isquiotibiales", imagen: "isquiotibiales", tipo: "tiempo", segundos: 60, duracion: "1 min", explicacion: "30 s por pierna, pierna estirada al frente, sin rebotes." },
        { nombre: "Flexor de cadera", imagen: "flexor-cadera", tipo: "tiempo", segundos: 60, duracion: "1 min", explicacion: "30 s por lado, en zancada con la rodilla de atrás en el suelo." },
        { nombre: "Rodillas al pecho", imagen: "rodillas-pecho", tipo: "tiempo", segundos: 40, duracion: "40 s", explicacion: "Acostado, abraza las rodillas para soltar la espalda baja." },
        { nombre: "Pecho en pared o puerta", imagen: "pecho-pared", tipo: "tiempo", segundos: 40, duracion: "40 s", explicacion: "Antebrazo apoyado y giras el cuerpo suavemente." },
        { nombre: "Hombro con brazo cruzado", imagen: "hombro-cruzado", tipo: "tiempo", segundos: 40, duracion: "40 s", explicacion: "20 s por lado. Sin dolor, solo tensión suave." },
        { nombre: "Antebrazo y muñeca", imagen: "antebrazo-muneca", tipo: "tiempo", segundos: 40, duracion: "40 s", explicacion: "Brazo estirado, palma hacia arriba y luego hacia abajo, tirando con la otra mano." }
      ],
      avisos: [
        "Reglas: nada de rebotes, no forzar, mantener cada posición entre 20 y 60 segundos."
      ],
      listas: [
        {
          titulo: "Después del enfriamiento",
          items: [
            "Tomar líquidos",
            "Comer carbohidratos y algo de proteína pronto",
            "Opcional: foam roller o frío (si se usa, sin obsesionarse)"
          ]
        }
      ]
    },

    {
      id: "hombro",
      boton: "Hombro y core",
      titulo: "Hombro y core",
      subtitulo: "Prevención de lesiones",
      notas: [
        "Hacer 2 o 3 veces por semana, después de jugar o entrenar.",
        "Sin dolor: pueden dar sensación de calor o quemazón muscular, pero si duele de verdad se para y se consulta a un fisioterapeuta.",
        "Subir la carga poco a poco, durante unas 4 semanas."
      ],
      ejercicios: [
        { nombre: "Rotación externa con banda", imagen: "rotacion-externa", tipo: "reps", series: 3, reps: 15, duracion: "3 x 15", explicacion: "Codo pegado al costado, gira el antebrazo hacia afuera con control." },
        { nombre: "Remo con banda", imagen: "remo-banda", tipo: "reps", series: 3, reps: 15, duracion: "3 x 15", explicacion: "Tira la banda hacia ti juntando los omóplatos." },
        { nombre: "Plancha", imagen: "plancha", tipo: "tiempo", series: 3, segundos: 30, duracion: "3 x 30 s", explicacion: "Cuerpo recto de cabeza a talones." },
        { nombre: "Plancha lateral", imagen: "plancha-lateral", tipo: "tiempo", series: 2, segundos: 20, porLado: true, duracion: "2 x 20 s por lado", explicacion: "Cadera arriba, cuerpo en línea." },
        { nombre: "Puente de glúteo", imagen: "puente-gluteo", tipo: "reps", series: 3, reps: 12, duracion: "3 x 12", explicacion: "Acostado, sube la cadera apretando los glúteos." }
      ]
    },

    {
      id: "sueno",
      boton: "Sueño",
      titulo: "Sueño",
      subtitulo: "Se puede marcar cada noche de torneo",
      listas: [
        {
          titulo: "Esta noche",
          items: [
            "Acostarme a mi hora normal, aunque el partido haya terminado tarde",
            "Pantallas fuera un rato antes de dormir",
            "Rutina relajante (ducha tibia, respirar profundo, música suave)",
            "Cuarto oscuro y fresco",
            "Dormir completo después del partido: es cuando el cuerpo repara el músculo"
          ]
        }
      ],
      notas: [
        "Referencia: las guías generales para adultos dicen 7 a 9 horas como mínimo, y los deportistas jóvenes suelen necesitar más. Jannik Sinner dice que duerme al menos 10 horas, pero esa cifra viene de una fuente de segunda mano."
      ]
    },

    {
      id: "comida",
      boton: "Comida",
      titulo: "Comida e hidratación",
      subtitulo: "Línea de tiempo del día del torneo",
      lineaDeTiempo: [
        { momento: "3 a 4 horas antes", texto: "Comida con carbohidratos y algo de proteína, fácil de digerir (arroz, pasta, papa, pollo, huevo)." },
        { momento: "1 hora antes", texto: "Snack ligero: banano, fruta o yogur." },
        { momento: "Durante el partido", texto: "Agua o bebida deportiva a sorbos. Si el partido pasa de 2 horas, carbohidratos (30 a 60 g por hora)." },
        { momento: "Primeros 30 min después", texto: "Líquidos y carbohidratos con algo de proteína (batido, banano, sándwich). Si hay otro partido en 1 o 2 horas, empezar de inmediato." },
        { momento: "Dentro de 3 horas", texto: "Comida completa (pollo, pasta, pescado, arroz, verduras, huevos, papa)." },
        { momento: "Antes de dormir", texto: "Si fue día de torneo, un snack ligero (vaso de leche, galletas con atún)." }
      ],
      bloques: [
        {
          titulo: "Hidratación",
          texto: "Pesarse antes y después del partido. Una guía sugiere tomar unas 20 onzas (590 ml) por cada libra (0.45 kg) perdida."
        }
      ],
      principios: {
        titulo: "Principios",
        items: [
          "Comida primero: la declaración de expertos de la ITF, la WTA y la ATP prioriza alimentos antes que suplementos.",
          "Nada nuevo el día del torneo: probar las comidas en los entrenamientos.",
          "Cada cuerpo es distinto: anotar qué te cae bien."
        ]
      }
    }
  ]
};
