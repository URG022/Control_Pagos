import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable'; // CAMBIO IMPORTANTE: Importación explícita
import Swal from 'sweetalert2';

const App = () => {
  // --- ESTADOS ---
  const [clientes, setClientes] = useState([]);
  const [transacciones, setTransacciones] = useState([]);
  const [clienteSeleccionado, setClienteSeleccionado] = useState(null);
  
  // Formulario estados
  const [nuevoCliente, setNuevoCliente] = useState("");
  const [monto, setMonto] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);

  // Edición
  const [editandoClienteId, setEditandoClienteId] = useState(null);
  const [editandoTransaccionId, setEditandoTransaccionId] = useState(null);

  // --- PERSISTENCIA ---
  useEffect(() => {
    const dataClientes = JSON.parse(localStorage.getItem('mis_clientes')) || [];
    const dataTransacciones = JSON.parse(localStorage.getItem('mis_transacciones')) || [];
    setClientes(dataClientes);
    setTransacciones(dataTransacciones);
  }, []);

  useEffect(() => {
    localStorage.setItem('mis_clientes', JSON.stringify(clientes));
    localStorage.setItem('mis_transacciones', JSON.stringify(transacciones));
  }, [clientes, transacciones]);

  // --- LOGICA CLIENTES ---
  const guardarCliente = () => {
    if (!nuevoCliente.trim()) {
      Swal.fire('Error', 'El nombre no puede estar vacío', 'error');
      return;
    }

    if (editandoClienteId) {
      const clientesActualizados = clientes.map(c => 
        c.id === editandoClienteId ? { ...c, nombre: nuevoCliente } : c
      );
      setClientes(clientesActualizados);
      if (clienteSeleccionado?.id === editandoClienteId) {
        setClienteSeleccionado({ ...clienteSeleccionado, nombre: nuevoCliente });
      }
      setEditandoClienteId(null);
      Swal.fire({ icon: 'success', title: 'Actualizado', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500 });
    } else {
      const nuevo = { id: Date.now(), nombre: nuevoCliente };
      setClientes([...clientes, nuevo]);
      Swal.fire({ icon: 'success', title: 'Agregado', toast: true, position: 'top-end', showConfirmButton: false, timer: 1500 });
    }
    setNuevoCliente("");
  };

  const prepararEdicionCliente = (cliente, e) => {
    e.stopPropagation();
    setNuevoCliente(cliente.nombre);
    setEditandoClienteId(cliente.id);
  };

  const eliminarCliente = (id, e) => {
    e.stopPropagation();
    Swal.fire({
      title: '¿Eliminar deudor?',
      text: "Se borrará todo el historial de esta persona.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Sí, eliminar'
    }).then((result) => {
      if (result.isConfirmed) {
        setClientes(clientes.filter(c => c.id !== id));
        setTransacciones(transacciones.filter(t => t.clienteId !== id));
        if (clienteSeleccionado?.id === id) setClienteSeleccionado(null);
        if (editandoClienteId === id) { setEditandoClienteId(null); setNuevoCliente(""); }
        Swal.fire('Eliminado', '', 'success');
      }
    });
  };

  // --- LOGICA TRANSACCIONES ---
  const guardarTransaccion = (tipo) => {
    if (!monto || !clienteSeleccionado) {
       Swal.fire('Atención', 'Ingresa un monto válido', 'warning');
       return;
    }
    
    const tipoFinal = editandoTransaccionId 
      ? transacciones.find(t => t.id === editandoTransaccionId).tipo 
      : tipo;

    const nuevaData = {
      id: editandoTransaccionId || Date.now(),
      clienteId: clienteSeleccionado.id,
      tipo: tipoFinal,
      descripcion: tipoFinal === 'ABONO' && !descripcion ? 'Abono a deuda' : descripcion,
      monto: parseFloat(monto),
      fecha
    };

    if (editandoTransaccionId) {
      setTransacciones(transacciones.map(t => t.id === editandoTransaccionId ? nuevaData : t));
      cancelarEdicionTransaccion();
      Swal.fire({ icon: 'success', title: 'Movimiento actualizado', toast: true, position: 'top-end', timer: 2000, showConfirmButton: false });
    } else {
      setTransacciones([...transacciones, nuevaData]);
      setMonto("");
      setDescripcion("");
      Swal.fire({ icon: 'success', title: 'Movimiento registrado', toast: true, position: 'top-end', timer: 2000, showConfirmButton: false });
    }
  };

  const prepararEdicionTransaccion = (transaccion) => {
    setMonto(transaccion.monto);
    setDescripcion(transaccion.descripcion);
    setFecha(transaccion.fecha);
    setEditandoTransaccionId(transaccion.id);
    // Scrollear hacia el formulario suavemente
    document.querySelector('.transaction-card')?.scrollIntoView({ behavior: 'smooth' });
  };

  const cancelarEdicionTransaccion = () => {
    setEditandoTransaccionId(null);
    setMonto("");
    setDescripcion("");
    setFecha(new Date().toISOString().split('T')[0]);
  };

  const eliminarTransaccion = (id) => {
    Swal.fire({
      title: '¿Borrar?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      confirmButtonText: 'Borrar'
    }).then((result) => {
      if (result.isConfirmed) {
        setTransacciones(transacciones.filter(t => t.id !== id));
        if (editandoTransaccionId === id) cancelarEdicionTransaccion();
        Swal.fire('Borrado', '', 'success');
      }
    });
  };

  const obtenerSaldo = (clienteId) => {
    const movs = transacciones.filter(t => t.clienteId === clienteId);
    const cargos = movs.filter(t => t.tipo === 'CARGO').reduce((acc, el) => acc + el.monto, 0);
    const abonos = movs.filter(t => t.tipo === 'ABONO').reduce((acc, el) => acc + el.monto, 0);
    return (cargos - abonos).toFixed(2);
  };

  // --- PDF ---
  const generarPDF = () => {
    try {
        if (!clienteSeleccionado) return;
        
        const doc = new jsPDF();
        const movsCliente = transacciones.filter(t => t.clienteId === clienteSeleccionado.id);
        
        // Encabezado
        doc.setFillColor(63, 81, 181); // Azul tipo indigo
        doc.rect(0, 0, 210, 40, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(22);
        doc.text("Estado de Cuenta", 14, 25);
        
        // Info Cliente
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(12);
        doc.text(`Cliente: ${clienteSeleccionado.nombre}`, 14, 50);
        doc.text(`Fecha Emisión: ${new Date().toLocaleDateString()}`, 14, 56);
        doc.text(`Saldo Pendiente: $${obtenerSaldo(clienteSeleccionado.id)}`, 14, 62);

        const tableRows = movsCliente.map(t => [
          t.fecha, 
          t.descripcion, 
          t.tipo, 
          `$${t.monto.toFixed(2)}`
        ]);

        // Usamos autoTable de forma explicita
        autoTable(doc, {
          head: [["Fecha", "Descripción", "Tipo", "Monto"]],
          body: tableRows,
          startY: 70,
          theme: 'grid',
          headStyles: { fillColor: [63, 81, 181] },
          styles: { fontSize: 10, cellPadding: 3 },
        });

        doc.save(`EstadoCuenta_${clienteSeleccionado.nombre}.pdf`);
    } catch (error) {
        console.error(error);
        Swal.fire('Error PDF', 'Hubo un problema generando el PDF. Revisa la consola.', 'error');
    }
  };

  return (
    <div className="dashboard-container">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>💰 ControlApp</h2>
        </div>

        <div className="sidebar-content">
          <div className="add-user-section">
            <label className="sidebar-label">Nuevo Deudor</label>
            <div className="input-row">
                <input 
                className="input-dark"
                placeholder="Nombre..." 
                value={nuevoCliente}
                onChange={(e) => setNuevoCliente(e.target.value)}
                />
                <button 
                className={`btn-icon-add ${editandoClienteId ? 'btn-warning' : ''}`}
                onClick={guardarCliente}
                title={editandoClienteId ? "Guardar Cambios" : "Agregar"}
                >
                {editandoClienteId ? "💾" : "➕"}
                </button>
            </div>
            {editandoClienteId && (
                <small className="cancel-edit" onClick={() => {setEditandoClienteId(null); setNuevoCliente("")}}>Cancelar edición</small>
            )}
          </div>

          <label className="sidebar-label" style={{marginTop: '2rem'}}>Mis Deudores</label>
          <ul className="user-list">
            {clientes.map(cliente => {
                const saldo = obtenerSaldo(cliente.id);
                const isSelected = clienteSeleccionado?.id === cliente.id;
                return (
                  <li 
                    key={cliente.id} 
                    className={`user-item ${isSelected ? 'active' : ''}`}
                    onClick={() => setClienteSeleccionado(cliente)}
                  >
                    <div className="user-info">
                      <span className="user-name">{cliente.nombre}</span>
                      <span className={`user-saldo ${saldo > 0 ? 'debt' : 'clean'}`}>
                        ${saldo}
                      </span>
                    </div>
                    {isSelected && (
                        <div className="user-actions">
                        <button onClick={(e) => prepararEdicionCliente(cliente, e)} title="Editar">✏️</button>
                        <button onClick={(e) => eliminarCliente(cliente.id, e)} title="Eliminar">🗑️</button>
                        </div>
                    )}
                  </li>
                )
            })}
          </ul>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        {clienteSeleccionado ? (
            <div className="content-wrapper">
                {/* HEADER DEL CLIENTE */}
                <header className="content-header">
                    <div>
                        <h1>{clienteSeleccionado.nombre}</h1>
                        <p className="text-muted">Gestión de cuenta y movimientos</p>
                    </div>
                    <div className="saldo-card">
                        <span>Saldo Total</span>
                        <h2 className={obtenerSaldo(clienteSeleccionado.id) > 0 ? 'text-red' : 'text-green'}>
                            ${obtenerSaldo(clienteSeleccionado.id)}
                        </h2>
                    </div>
                </header>

                {/* FORMULARIO DE MOVIMIENTO */}
                <div className={`card transaction-card ${editandoTransaccionId ? 'editing-mode' : ''}`}>
                    <div className="card-title">
                        {editandoTransaccionId ? "✏️ Editando Movimiento" : "📝 Nuevo Movimiento"}
                    </div>
                    
                    <div className="form-grid">
                        <div className="form-group">
                            <label>Fecha</label>
                            <input type="date" value={fecha} onChange={e => setFecha(e.target.value)} />
                        </div>
                        <div className="form-group">
                            <label>Monto</label>
                            <input type="number" placeholder="0.00" value={monto} onChange={e => setMonto(e.target.value)} />
                        </div>
                        <div className="form-group desc">
                            <label>Descripción</label>
                            <input type="text" placeholder="Ej. Diseño Documento" value={descripcion} onChange={e => setDescripcion(e.target.value)} />
                        </div>
                    </div>

                    <div className="form-actions">
                        {editandoTransaccionId ? (
                            <>
                            <button className="btn btn-primary" onClick={() => guardarTransaccion()}>Guardar Cambios</button>
                            <button className="btn btn-secondary" onClick={cancelarEdicionTransaccion}>Cancelar</button>
                            </>
                        ) : (
                            <>
                            <button className="btn btn-danger" onClick={() => guardarTransaccion('CARGO')}>📉 Deuda</button>
                            <button className="btn btn-success" onClick={() => guardarTransaccion('ABONO')}>📈 Pago</button>
                            </>
                        )}
                    </div>
                </div>

                {/* HISTORIAL */}
                <div className="card">
                    <div className="table-header">
                        <h3>Historial de Movimientos</h3>
                        <button className="btn btn-outline" onClick={generarPDF}>
                            📄 Descargar Estado de Cuenta
                        </button>
                    </div>
                    
                    <div className="table-responsive">
                        <table>
                            <thead>
                                <tr>
                                    <th>Fecha</th>
                                    <th>Descripción</th>
                                    <th>Tipo</th>
                                    <th>Monto</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transacciones
                                    .filter(t => t.clienteId === clienteSeleccionado.id)
                                    .map(t => (
                                    <tr key={t.id}>
                                        <td>{t.fecha}</td>
                                        <td>{t.descripcion}</td>
                                        <td><span className={`badge ${t.tipo}`}>{t.tipo}</span></td>
                                        <td className="font-bold">${t.monto.toFixed(2)}</td>
                                        <td>
                                            <button className="action-btn edit" onClick={() => prepararEdicionTransaccion(t)}>✏️</button>
                                            <button className="action-btn delete" onClick={() => eliminarTransaccion(t.id)}>🗑️</button>
                                        </td>
                                    </tr>
                                ))}
                                {transacciones.filter(t => t.clienteId === clienteSeleccionado.id).length === 0 && (
                                    <tr><td colSpan="5" className="text-center">No hay movimientos registrados</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        ) : (
            <div className="empty-state">
                <div className="empty-icon">👋</div>
                <h2>Bienvenido a tu Control de Pagos</h2>
                <p>Selecciona un deudor del menú lateral o agrega uno nuevo para comenzar.</p>
            </div>
        )}
      </main>
    </div>
  );
};

export default App;