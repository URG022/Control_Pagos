# 💸 Control de Pagos Personal

Aplicación web desarrollada en **React** para la gestión financiera personal. Permite llevar un registro detallado de deudores, abonos, cargos y generar reportes profesionales en PDF.

> **Nota:** Este proyecto utiliza `LocalStorage` para la persistencia de datos, asegurando que la información se mantenga privada en el dispositivo del usuario.


## ⚙️ Funcionalidades Principales

- **Gestión de Deudores (CRUD):** Agregar, editar y eliminar personas con deuda.
- **Control de Transacciones:**
  - Registro de cargos (aumenta la deuda).
  - Registro de abonos (disminuye la deuda).
  - Cálculo automático de saldos en tiempo real.
- **Reportes PDF:** Generación de estados de cuenta detallados con `jsPDF`.
- **Persistencia de Datos:** Los datos no se pierden al recargar (LocalStorage).
- **Interfaz Moderna:** Diseño Responsive con Sidebar oscuro y tarjetas (CSS puro).

## 🛠️ Tecnologías Utilizadas

Este proyecto fue creado como práctica de ingeniería de software moderna:

- **Core:** [React 18](https://reactjs.org/) + [Vite](https://vitejs.dev/)
- **Estilos:** CSS3 Custom Properties (Variables) & Flexbox/Grid Layout
- **Librerías Clave:**
  - `jspdf` & `jspdf-autotable`: Para la generación de reportes.
  - `sweetalert2`: Para notificaciones y modales interactivos.

