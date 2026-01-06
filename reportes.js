async function obtenerDatos() {
  const usuarioId = localStorage.getItem("usuario_id");

  const { data } = await supabase
    .from("jornadas")
    .select("*")
    .eq("usuario_id", usuarioId);

  return data;
}

async function exportarExcel() {
  const datos = await obtenerDatos();
  const ws = XLSX.utils.json_to_sheet(datos);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Reporte");
  XLSX.writeFile(wb, "reporte_salarios.xlsx");
}

async function exportarPDF() {
  const datos = await obtenerDatos();
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  doc.text("Reporte de Jornadas", 10, 10);

  datos.forEach((d, i) => {
    doc.text(
      `${d.fecha} - ${d.horas_trabajadas} hs - ${d.pago_dia} Gs`,
      10,
      20 + i * 8
    );
  });

  doc.save("reporte_salarios.pdf");
}
