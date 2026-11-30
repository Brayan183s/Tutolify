import { encryptUsername, usernameHash, hashPassword } from '../src/services/credentials.js';

const carreras = ['Ingeniería en Sistemas Computacionales', 'Ingeniería Electromecánica', 'Administración', 'Industrias Alimentarias', 'Contaduría'];
const areas = ['Psicología', 'Servicios médicos', 'Asesoría académica', 'Trabajo social', 'Becas'];
const alumnos = [
  'Ana Sofía Martínez López', 'José Ángel Hernández Ruiz', 'Valeria Torres García', 'Diego Alejandro Ramírez Soto',
  'María Fernanda Díaz Cruz', 'Luis Eduardo González Pérez', 'Camila Jiménez Ávila', 'Emiliano Reyes Núñez',
  'Lucía Castillo Vargas', 'Santiago Moreno Medina', 'Renata Flores Ríos', 'Mateo Aguilar Salazar',
  'Ximena Navarro Ortiz', 'Sebastián Vázquez Lara', 'Regina Mendoza Campos', 'Nicolás Herrera León',
  'Daniela Espinoza Vega', 'Leonardo Cervantes Luna', 'Paula Sánchez Delgado', 'Andrés Gutiérrez Molina',
  'Isabella Romero Trejo', 'Gabriel Pacheco Ibarra', 'Natalia Fuentes Solís', 'Ángel Cabrera Valdez',
];

function dateBefore(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

export default async function seed(conn) {
  // Cuentas y personas ficticias: solo demostración local.
  const tutors = [
  [
    "tutor.garcia",
    "Tutolify-Garcia1",
    "Prof. María Elena García Ruiz"
  ],
  [
    "tutor.lopez",
    "Tutolify-Lopez2",
    "Prof. Jorge Alberto López Díaz"
  ],
  [
    "tutor.ramos",
    "Tutolify-Ramos3",
    "Prof. Laura Patricia Ramos Soto"
  ]
];
  await conn.beginTransaction();
  try {
    await conn.execute('INSERT INTO roles (nombre) VALUES (?), (?)', ['tutor', 'administrador']);
    for (const nombre of carreras) await conn.execute('INSERT INTO carreras (nombre) VALUES (?)', [nombre]);
    for (const nombre of areas) await conn.execute('INSERT INTO areas_apoyo (nombre) VALUES (?)', [nombre]);
    const [[rol]] = await conn.execute('SELECT id FROM roles WHERE nombre = ?', ['tutor']);
    const [careerRows] = await conn.execute('SELECT id FROM carreras ORDER BY id');
    const [areaRows] = await conn.execute('SELECT id FROM areas_apoyo ORDER BY id');
    for (const [index, [username, password, nombre]] of tutors.entries()) {
      if (!/^[a-z0-9._]{4,30}$/.test(username)) throw new Error('Usuario de prueba inválido.');
      const [user] = await conn.execute('INSERT INTO usuarios (usuario_cifrado, usuario_hash, password_hash, rol_id) VALUES (?, ?, ?, ?)',
        [encryptUsername(username), usernameHash(username), await hashPassword(password), rol.id]);
      const [tutor] = await conn.execute('INSERT INTO tutores (usuario_id, nombre_completo) VALUES (?, ?)', [user.insertId, nombre]);
      const studentIds = [];
      for (let offset = 0; offset < 8; offset++) {
        const position = index * 8 + offset;
        const [student] = await conn.execute('INSERT INTO alumnos (tutor_id, numero_control, nombre_completo, correo, telefono, carrera_id, semestre, grupo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [tutor.insertId, String(20260001 + position), alumnos[position], `alumno${position + 1}@itszn.edu.mx`, String(4981000000 + position), careerRows[position % 5].id, position % 10 + 1, ['A', 'B', 'C'][position % 3]]);
        studentIds.push(student.insertId);
      }
      for (let n = 0; n < 7; n++) {
        await conn.execute('INSERT INTO tutorias (alumno_id, tutor_id, tipo, fecha, observaciones, eliminado_en) VALUES (?, ?, ?, ?, ?, ?)',
          [studentIds[n % 4], tutor.insertId, n % 2 ? 'atencion_individual' : 'entrevista_inicial', dateBefore(n * 7 + 1),
            n % 2 ? 'Se acordó un plan de estudio y seguimiento de las actividades académicas.' : 'Entrevista de seguimiento: se revisaron las metas y necesidades del semestre.', n === 6 ? `${dateBefore(1)} 12:00:00` : null]);
      }
      for (let n = 0; n < 4; n++) {
        await conn.execute('INSERT INTO canalizaciones (alumno_id, tutor_id, area_apoyo_id, motivo, fecha, estatus, eliminado_en) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [studentIds[n], tutor.insertId, areaRows[(index + n) % 5].id, 'Se solicita orientación y acompañamiento para apoyar el desarrollo integral del alumno.', dateBefore(n * 6 + 1), n % 2 ? 'atendida' : 'pendiente', n === 3 ? `${dateBefore(1)} 12:00:00` : null]);
      }
    }
    await conn.commit();
  } catch (error) { await conn.rollback(); throw error; }
}
