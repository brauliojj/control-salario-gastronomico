import { supabase } from "./supabase.js";

/* ========= UTIL: USUARIO ACTUAL ========= */
async function getUser() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Usuario no autenticado");
  return user;
}

/* ========= CALCULAR HORAS ========= */
function calcularHoras(entrada, salida) {
  const e = new Date(`1970-01-01T${entrada}:00`);
  let s = new Date(`1970-01-01T${salida}:00`);

  if (s <= e) {
    s.setDate(s.getDate() + 1);
  }

  return (s - e) / (1000 * 60 * 60);
}

function formatearHorasDecimal(horasDecimal) {
  const horas = Math.floor(horasDecimal);
  const minutos = Math.round((horasDecimal - horas) * 60);

  return `${String(horas).padStart(2, "0")}:${String(minutos).padStart(2, "0")}`;
}


/* ========= GUARDAR ========= */
async function guardarJornada() {
  try {
    const user = await getUser();

    const fecha = document.getElementById("fecha").value;
    const entrada = document.getElementById("entrada").value;
    const salida = document.getElementById("salida").value;
    const salario = Number(document.getElementById("salario").value);

    if (!fecha || !entrada || !salida || !salario) {
      alert("Completá todos los campos");
      return;
    }

    const horas = calcularHoras(entrada, salida);
    const total = horas * salario;

    const { error } = await supabase.from("jornadas").insert([{
      user_id: user.id,
      fecha,
      hora_entrada: entrada,
      hora_salida: salida,
      salario_por_hora: salario,
      horas_trabajadas: horas,
      total_dia: total
    }]);

    if (error) throw error;

    await cargarJornadas();
    await totalPorSemana();
    await totalPorMes();
    await totalPorAnio();

  } catch (err) {
    console.error(err);
    alert(err.message || "Error al guardar");
  }
}

/* ========= LISTAR ========= */
async function cargarJornadas() {
  const user = await getUser();

  const { data, error } = await supabase
    .from("jornadas")
    .select("*")
    .eq("user_id", user.id)
    .order("fecha", { ascending: false });

  if (error) {
    console.error(error);
    return;
  }

  const tbody = document.getElementById("tabla-body");
  const totalLabel = document.getElementById("total-general");

  tbody.innerHTML = "";
  let totalGeneral = 0;

  data.forEach(j => {
    totalGeneral += Number(j.total_dia);

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${j.fecha}</td>
      <td>${j.hora_entrada}</td>
      <td>${j.hora_salida}</td>
      <td>${formatearHorasDecimal(j.horas_trabajadas)}</td>
      <td>${Number(j.total_dia).toFixed(0)} Gs</td>
    `;
    tbody.appendChild(tr);
  });

  totalLabel.innerText = `Total: ${totalGeneral.toFixed(0)} Gs`;
}

/* ========= TOTAL POR SEMANA ========= */
async function totalPorSemana() {
  const user = await getUser();

  const { data } = await supabase
    .from("jornadas")
    .select("fecha, total_dia")
    .eq("user_id", user.id);

  const semanas = {};

  data.forEach(j => {
    const f = new Date(j.fecha);
    const inicio = new Date(f);
    inicio.setDate(f.getDate() - f.getDay());

    const key = inicio.toISOString().slice(0, 10);
    semanas[key] = (semanas[key] || 0) + Number(j.total_dia);
  });

  const ul = document.getElementById("lista-semana");
  ul.innerHTML = "";

  Object.entries(semanas).forEach(([semana, total]) => {
    const li = document.createElement("li");
    li.innerText = `Semana ${semana}: ${total.toFixed(0)} Gs`;
    ul.appendChild(li);
  });
}

/* ========= TOTAL POR MES ========= */
async function totalPorMes() {
  const user = await getUser();

  const { data } = await supabase
    .from("jornadas")
    .select("fecha, total_dia")
    .eq("user_id", user.id);

  const meses = {};

  data.forEach(j => {
    const f = new Date(j.fecha);
    const key = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}`;
    meses[key] = (meses[key] || 0) + Number(j.total_dia);
  });

  const ul = document.getElementById("lista-mes");
  ul.innerHTML = "";

  Object.entries(meses).forEach(([mes, total]) => {
    const li = document.createElement("li");
    li.innerText = `Mes ${mes}: ${total.toFixed(0)} Gs`;
    ul.appendChild(li);
  });
}

/* ========= TOTAL POR AÑO ========= */
async function totalPorAnio() {
  const user = await getUser();

  const { data } = await supabase
    .from("jornadas")
    .select("fecha, total_dia")
    .eq("user_id", user.id);

  const anios = {};

  data.forEach(j => {
    const anio = new Date(j.fecha).getFullYear();
    anios[anio] = (anios[anio] || 0) + Number(j.total_dia);
  });

  const ul = document.getElementById("lista-anio");
  ul.innerHTML = "";

  Object.entries(anios)
    .sort((a, b) => b[0] - a[0])
    .forEach(([anio, total]) => {
      const li = document.createElement("li");
      li.innerText = `Año ${anio}: ${total.toFixed(0)} Gs`;
      ul.appendChild(li);
    });
}

/* ========= OBTENER DATOS ========= */
async function obtenerJornadas() {
  const user = await getUser();

  const { data, error } = await supabase
    .from("jornadas")
    .select("*")
    .eq("user_id", user.id)
    .order("fecha", { ascending: false });

  if (error) {
    console.error(error);
    return [];
  }

  return data;
}

/* ========= EXCEL ========= */
async function exportarExcel() {
  const data = await obtenerJornadas();

  const filas = data.map(j => ({
    Fecha: j.fecha,
    Entrada: j.hora_entrada,
    Salida: j.hora_salida,
    Horas: Number(j.horas_trabajadas).toFixed(2),
    Total: Number(j.total_dia).toFixed(0)
  }));

  const ws = XLSX.utils.json_to_sheet(filas);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Jornadas");

  XLSX.writeFile(wb, "reporte_jornadas.xlsx");
}

/* ========= PDF ========= */
async function exportarPDF() {
  const data = await obtenerJornadas();
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  doc.text("Reporte de Jornadas", 10, 10);

  let y = 20;
  data.forEach(j => {
    doc.text(
      `${j.fecha} | ${j.hora_entrada}-${j.hora_salida} | ${Number(j.total_dia).toFixed(0)} Gs`,
      10,
      y
    );
    y += 8;
    if (y > 280) {
      doc.addPage();
      y = 20;
    }
  });

  doc.save("reporte_jornadas.pdf");
}

/* ========= EXPORT ÚNICO (CLAVE) ========= */
export {
  guardarJornada,
  cargarJornadas,
  totalPorSemana,
  totalPorMes,
  totalPorAnio,
  exportarExcel,
  exportarPDF
};
