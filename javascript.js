// --- CONFIGURACIÓN Y DATOS ---


/**
 * Array para registrar todas las citas reservadas.
 * Cada reserva es un objeto con: id, nombre, telefono, fecha, hora, servicios[], total, fecha_creacion.
 * Este array se usa para validar el límite de 30 clientes por día y evitar horas duplicadas.
 */
let array_de_registro = [];


/**
 * Lista de servicios disponibles con su ID, nombre y precio.
 * Se usa para poblar el <select> de servicios y calcular el total.
 * Regla: No se puede agregar el mismo servicio dos veces.
 */
const servicios_disponibles = [
    { id: "engrase_general", nombre: "Engrase General", precio: 5 },
    { id: "engrase_completo", nombre: "Engrase Completo", precio: 8 },
    { id: "frenos", nombre: "Sistema de Frenos", precio: 4 },
    { id: "alineado_rin", nombre: "Alineado de Rin", precio: 15 },
    { id: "parchado", nombre: "Parchado de Neumático", precio: 2 },
    { id: "cambio_neumatico", nombre: "Cambio de Neumático", precio: 10 },
    { id: "pintado_rin", nombre: "Pintado de Rines", precio: 5 },
    { id: "cambio_llanta", nombre: "Cambio de Llanta", precio: 15 }
];


/**
 * Variable "let" para almacenar el total acumulado por servicios seleccionados.
 * Se actualiza en tiempo real cada vez que se agrega o elimina un servicio.
 * Se muestra al usuario en el display con clase "total-display".
 */
let total_por_servicios = 0;


/**
 * ID del servicio actualmente seleccionado en el <select> de servicios.
 * Se actualiza cada vez que el usuario cambia la selección.
 * Se usa para saber qué servicio agregar cuando se presiona "Agregar Servicio".
 */
let servicio_seleccionado_id = null;


/**
 * Nombres de los meses en español.
 * Se usa para generar las opciones del <select> de mes.
 */
const nombres_meses = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];


/**
 * Constante con el límite máximo de clientes por día (30).
 * Regla del negocio: Máximo 30 clientes por día.
 */
const MAX_CLIENTES_POR_DIA = 30;


/**
 * Constante con la hora de apertura (6 AM en formato 24h = 6.0).
 * Se usa para validar que la hora seleccionada esté dentro del horario.
 */
const HORA_APERTURA = 6;


/**
 * Constante con la hora de cierre (4 PM en formato 24h = 16.0).
 * Se usa para validar que la hora seleccionada esté dentro del horario.
 * La última cita posible es a las 3:40 PM.
 */
const HORA_CIERRE = 16;


/**
 * Intervalo de tiempo entre citas en minutos (20 minutos).
 * Se usa para generar los tramos de hora en el <select> de hora.
 */
const INTERVALO_MINUTOS = 20;


// --- FUNCIONES DE UTILIDAD ---


/**
 * Función para generar un ID único simple basado en el timestamp actual.
 * Se usa para crear un identificador único para cada reserva en el array_de_registro.
 * Combina la hora actual en base36 con un número aleatorio para mayor unicidad.
 * @returns {string} ID único
 */
function generar_id_unico() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}


/**
 * Función para obtener el nombre del servicio dado su ID.
 * Busca en el array servicios_disponibles y retorna el nombre.
 * Si no se encuentra, retorna "Desconocido".
 * @param {string} id - ID del servicio
 * @returns {string} Nombre del servicio
 */
function obtener_nombre_servicio(id) {
    const servicio = servicios_disponibles.find(s => s.id === id);
    return servicio ? servicio.nombre : "Desconocido";
}


/**
 * Función para obtener el precio del servicio dado su ID.
 * Busca en el array servicios_disponibles y retorna el precio.
 * Si no se encuentra, retorna 0.
 * @param {string} id - ID del servicio
 * @returns {number} Precio del servicio
 */
function obtener_precio_servicio(id) {
    const servicio = servicios_disponibles.find(s => s.id === id);
    return servicio ? servicio.precio : 0;
}


/**
 * Función para formatear la hora del select (ej: "06:00 AM") a un número decimal para comparar.
 * Esto permite saber si la hora está dentro del horario de atención (6 AM a 4 PM).
 * Convierte formato 12h a 24h y suma los minutos como fracción decimal.
 * @param {string} hora_str - Hora en formato "HH:MM AM/PM"
 * @returns {number} Hora en formato decimal (24h)
 */
function hora_select_a_decimal(hora_str) {
    // Extrae la hora y los minutos, y el sufijo AM/PM
    const partes = hora_str.split(" ");
    const [h, m] = partes[0].split(":").map(Number);
    const ampm = partes[1];
    
    let hora_24 = h;
    // Si es PM y no es mediodía (12), sumar 12 horas
    if (ampm === "PM" && h !== 12) hora_24 += 12;
    // Si es AM y es mediodía (12), convertir a 0 (medianoche)
    if (ampm === "AM" && h === 12) hora_24 = 0;
    
    // Retornar la hora completa incluyendo los minutos como fracción decimal
    return hora_24 + (m / 60);
}


/**
 * Función para formatear una fecha como string "DD/MM/AAAA".
 * Asegura que el día y mes tengan dos dígitos (ej: "05" en vez de "5").
 * @param {number} dia - Día del mes
 * @param {number} mes - Mes (1-12)
 * @param {number} anio - Año
 * @returns {string} Fecha formateada
 */
function formatear_fecha(dia, mes, anio) {
    const dia_str = dia < 10 ? "0" + dia : dia;
    const mes_str = mes < 10 ? "0" + mes : mes;
    return dia_str + "/" + mes_str + "/" + anio;
}
// --- LÓGICA DE FECHAS Y HORARIOS ---


/**
 * Función para verificar si una fecha es válida y no es en el pasado.
 * Retorna true si es válida, false si no.
 * Valida que la fecha no sea anterior a hoy y que sea una fecha real (ej: no 30 de febrero).
 * @param {number} dia - Día del mes
 * @param {number} mes - Mes (1-12)
 * @param {number} anio - Año
 * @returns {boolean} true si la fecha es válida, false si no
 */
function es_fecha_valida(dia, mes, anio) {
    const hoy = new Date();
    // Crear la fecha ingresada en el huso horario local
    const fecha_ingresada = new Date(anio, mes - 1, dia);
    // Crear la fecha de hoy a medianoche para comparar correctamente
    const hoy_start = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    
    // Bloquear fechas en el pasado (anteriores a hoy)
    if (fecha_ingresada < hoy_start) {
        return false;
    }
    
    // Validar que la fecha sea real (ej: no 30 de febrero)
    // Si la fecha se "rollover", los valores de getDate(), getMonth(), getFullYear() cambiarán
    if (fecha_ingresada.getDate() !== dia || 
        fecha_ingresada.getMonth() !== (mes - 1) || 
        fecha_ingresada.getFullYear() !== anio) {
        return false;
    }
    
    return true;
}


/**
 * Función para verificar si hay cupo disponible el día seleccionado.
 * Regla: Máximo 30 clientes por día.
 * Cuenta cuántas citas existen ya para esa fecha en el array_de_registro.
 * @param {number} dia - Día del mes
 * @param {number} mes - Mes (1-12)
 * @param {number} anio - Año
 * @returns {boolean} true si hay cupo, false si está lleno
 */
function hay_cupo_disponible(dia, mes, anio) {
    // Filtrar las citas que coinciden con la fecha seleccionada
    const citas_dia = array_de_registro.filter(cita => {
        return cita.fecha.dia === dia && 
               cita.fecha.mes === mes && 
               cita.fecha.anio === anio;
    });
    
    // Retornar true si hay menos de 30 citas para ese día
    return citas_dia.length < MAX_CLIENTES_POR_DIA;
}


/**
 * Función para verificar si la hora seleccionada está dentro del horario de atención (6 AM a 4 PM).
 * @param {string} hora_str - Hora en formato "HH:MM AM/PM"
 * @returns {boolean} true si la hora está en horario, false si no
 */
function hora_en_horario(hora_str) {
    const hora_decimal = hora_select_a_decimal(hora_str);
    // La hora debe ser >= 6 AM y < 4 PM (la última cita es a las 3:40 PM)
    return hora_decimal >= HORA_APERTURA && hora_decimal < HORA_CIERRE;
}


/**
 * Función para verificar si la hora ya está ocupada en el array_de_registro para esa fecha y hora exacta.
 * @param {number} dia - Día del mes
 * @param {number} mes - Mes (1-12)
 * @param {number} anio - Año
 * @param {string} hora_str - Hora en formato "HH:MM AM/PM"
 * @returns {boolean} true si la hora está ocupada, false si está libre
 */
function hora_ocupada(dia, mes, anio, hora_str) {
    // Verificar si existe alguna cita con la misma fecha y hora
    return array_de_registro.some(cita => {
        return cita.fecha.dia === dia && 
               cita.fecha.mes === mes && 
               cita.fecha.anio === anio && 
               cita.hora === hora_str;
    });
}
// --- LÓGICA DE SERVICIOS ---


/**
 * Función para agregar un servicio a la lista visible.
 * Valida que haya un servicio seleccionado, que no esté ya agregado,
 * actualiza total_por_servicios y crea un <li> en la lista visible.
 */
function agregar_servicio() {
    // Si no hay servicio seleccionado en el <select>, mostrar mensaje de error
    if (!servicio_seleccionado_id) {
        mostrar_error_inline("select_servicios", "Por favor, selecciona un servicio para agregar.");
        return;
    }
    
    // Obtener la lista visible de servicios agregados
    const lista_servicios = document.querySelector("#lista_servicios");
    const servicios_en_lista = Array.from(lista_servicios.children).map(li => li.dataset.id);
    
    // Verificar si el servicio ya fue agregado (no puede repetirse - regla del negocio)
    if (servicios_en_lista.includes(servicio_seleccionado_id)) {
        mostrar_error_inline("select_servicios", "Este servicio ya fue agregado a tu cita.");
        return;
    }
    
    // Remover cualquier mensaje de error previo del select de servicios
    limpiar_error_inline("select_servicios");
    
    // Obtener detalles del servicio (precio y nombre)
    const precio = obtener_precio_servicio(servicio_seleccionado_id);
    const nombre = obtener_nombre_servicio(servicio_seleccionado_id);
    
    // Calcular el nuevo total sumando el precio del servicio agregado
    total_por_servicios += precio;
    
    // Crear un elemento <li> para mostrar el servicio agregado con su botón de eliminar
    const li = document.createElement("li");
    li.dataset.id = servicio_seleccionado_id;
    li.innerHTML = "" +
        "<span class=\"text-white font-semibold\">" + nombre + "</span>" +
        "<span class=\"flex items-center gap-2\">" +
            "<span class=\"text-cyber-cyan font-bold\">$" + precio + ".00</span>" +
            "<button type=\"button\" class=\"btn-eliminar-servicio\" onclick=\"eliminar_servicio('" + servicio_seleccionado_id + "')\">" +
                "<i class=\"fa-solid fa-times\"></i> Eliminar" +
            "</button>" +
        "</span>";
    
    // Agregar a la lista visible
    lista_servicios.appendChild(li);
    
    // Actualizar el display del total en tiempo real
    actualizar_display_total();
    
    // Resetear el <select> de servicios a su valor por defecto
    document.querySelector("#select_servicios").value = "";
    servicio_seleccionado_id = null;
    
    // Remover el mensaje de error del select de servicios
    limpiar_error_inline("select_servicios");
}


/**
 * Función para eliminar un servicio de la lista visible.
 * Resta el precio del servicio del total_por_servicios y elimina el <li> correspondiente.
 * @param {string} id_servicio - ID del servicio a eliminar
 */
function eliminar_servicio(id_servicio) {
    // Obtener el precio del servicio para restarlo del total
    const precio = obtener_precio_servicio(id_servicio);
    
    // Restar el precio del total acumulado
    total_por_servicios -= precio;
    
    // Obtener la lista visible y encontrar el <li> correspondiente al servicio
    const lista_servicios = document.querySelector("#lista_servicios");
    const li_para_eliminar = Array.from(lista_servicios.children).find(li => li.dataset.id === id_servicio);
    
    // Si se encuentra el <li>, eliminarlo del DOM
    if (li_para_eliminar) {
        lista_servicios.removeChild(li_para_eliminar);
    }
    
    // Actualizar el display del total en tiempo real
    actualizar_display_total();
}


/**
 * Función para actualizar el texto que muestra el total_por_servicios en el DOM.
 * Busca el elemento con selector "#display_total" y actualiza su contenido.
 */
function actualizar_display_total() {
    const display_total = document.querySelector("#display_total");
    if (display_total) {
        // Mostrar el total con formato de moneda ($XX.00)
        display_total.textContent = "Total por servicios: $" + total_por_servicios.toFixed(2);
    }
}
// --- FUNCIONES DE VALIDACIÓN INLINE ---


/**
 * Función para mostrar un mensaje de error inline (debajo del campo) con estilo cyber.
 * Crea un <span> con la clase cyber-error-msg y lo inserta después del campo.
 * También añade la clase "error" al campo para resaltarlo en rojo.
 * @param {string} campo_id - ID del campo HTML que tiene el error
 * @param {string} mensaje - Mensaje de error a mostrar
 */
function mostrar_error_inline(campo_id, mensaje) {
    const campo = document.querySelector("#" + campo_id);
    if (!campo) return;
    
    // Remover mensaje de error previo si existe
    limpiar_error_inline(campo_id);
    
    // Crear el elemento span con el mensaje de error y estilo cyber
    const span_error = document.createElement("span");
    span_error.className = "cyber-error-msg";
    span_error.textContent = mensaje;
    
    // Insertar el mensaje de error justo después del campo
    campo.parentNode.insertBefore(span_error, campo.nextSibling);
    
    // Añadir clase "error" al campo para resaltarlo en rojo (definida en Estilo.css)
    if (campo.classList) {
        campo.classList.add("error");
    }
}


/**
 * Función para limpiar (eliminar) un mensaje de error inline de un campo.
 * Busca el span con clase cyber-error-msg después del campo y lo elimina.
 * También remueve la clase "error" del campo.
 * @param {string} campo_id - ID del campo HTML del cual limpiar el error
 */
function limpiar_error_inline(campo_id) {
    const campo = document.querySelector("#" + campo_id);
    if (!campo) return;
    
    // Buscar el mensaje de error inline (span con clase cyber-error-msg) después del campo
    const siguiente = campo.nextSibling;
    if (siguiente && siguiente.className === "cyber-error-msg") {
        // Eliminar el mensaje de error del DOM
        campo.parentNode.removeChild(siguiente);
    }
    
    // Remover la clase "error" del campo para quitar el resaltado rojo
    if (campo.classList) {
        campo.classList.remove("error");
    }
}
// --- LÓGICA DEL FORMULARIO ---


/**
 * Función principal que genera todo el contenido HTML del formulario de citas.
 * Se llama cuando el DOM está listo y reemplaza el contenido del div "#formulario-container".
 * Crea el formulario con todos los campos: nombre, teléfono, fecha, hora, servicios, total y botón.
 */
function generar_formulario_cita() {
    // Obtener el contenedor donde se insertará el formulario
    const contenedor = document.querySelector("#formulario-container");
    if (!contenedor) return;
    
    // Generar las opciones del <select> de año (año actual + 2 años)
    const anio_actual = new Date().getFullYear();
    let opciones_anio = "";
    for (let i = anio_actual; i <= anio_actual + 2; i++) {
        opciones_anio += "<option value=\"" + i + "\">" + i + "</option>";
    }
    
    // Construir todo el HTML del formulario con clases Tailwind y estilos cyber
    const html_formulario = "" +
        "<form id=\"formulario_cita\">" +
            "<!-- Campo de Nombre de Usuario -->" +
            "<div class=\"mb-6\">" +
                "<label for=\"input_nombre\" class=\"block text-sm font-bold text-cyber-cyan uppercase tracking-wider mb-2\">" +
                    "<i class=\"fa-solid fa-user text-cyber-red mr-1\"></i> Nombre de Usuario *" +
                "</label>" +
                "<input type=\"text\" id=\"input_nombre\" placeholder=\"Ej: Optimus Prime\"" +
                    " class=\"cyber-input\" required>" +
                "<span id=\"error_input_nombre\" class=\"cyber-error-msg\" style=\"display:none;\"></span>" +
            "</div>" +
            
            "<!-- Campo de Teléfono -->" +
            "<div class=\"mb-6\">" +
                "<label for=\"input_telefono\" class=\"block text-sm font-bold text-cyber-cyan uppercase tracking-wider mb-2\">" +
                    "<i class=\"fa-solid fa-phone text-cyber-red mr-1\"></i> Teléfono de Contacto *" +
                "</label>" +
                "<input type=\"tel\" id=\"input_telefono\" placeholder=\"Ej: +503 911\"" +
                    " class=\"cyber-input-phone\" required>" +
                "<span id=\"error_input_telefono\" class=\"cyber-error-msg\" style=\"display:none;\"></span>" +
            "</div>" +
            
            "<!-- Selectores de Fecha: Día, Mes y Año en 3 columnas -->" +
            "<div class=\"grid sm:grid-cols-3 gap-4 mb-6\">" +
                "<div>" +
                    "<label for=\"select_dia\" class=\"block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2\">Día</label>" +
                    "<select id=\"select_dia\" class=\"cyber-select\" required>" +
                        "<option value=\"\">-- Día --</option>" +
                    "</select>" +
                    "<span id=\"error_select_dia\" class=\"cyber-error-msg\" style=\"display:none;\"></span>" +
                "</div>" +
                "<div>" +
                    "<label for=\"select_mes\" class=\"block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2\">Mes</label>" +
                    "<select id=\"select_mes\" class=\"cyber-select\" required>" +
                        "<option value=\"\">-- Mes --</option>" +
                    "</select>" +
                    "<span id=\"error_select_mes\" class=\"cyber-error-msg\" style=\"display:none;\"></span>" +
                "</div>" +
                "<div>" +
                    "<label for=\"select_anio\" class=\"block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2\">Año</label>" +
                    "<select id=\"select_anio\" class=\"cyber-select\" required>" +
                        "<option value=\"\">-- Año --</option>" +
                        opciones_anio +
                    "</select>" +
                    "<span id=\"error_select_anio\" class=\"cyber-error-msg\" style=\"display:none;\"></span>" +
                "</div>" +
            "</div>" +
            
            "<!-- Selector de Hora: Tramos de 20 minutos desde 06:00 AM hasta 03:40 PM -->" +
            "<div class=\"mb-6\">" +
                "<label for=\"select_hora\" class=\"block text-sm font-bold text-cyber-cyan uppercase tracking-wider mb-2\">" +
                    "<i class=\"fa-solid fa-clock text-cyber-red mr-1\"></i> Hora (06:00 AM - 03:40 PM) *" +
                "</label>" +
                "<select id=\"select_hora\" class=\"cyber-select\" required>" +
                    "<option value=\"\">-- Selecciona una hora --</option>" +
                "</select>" +
                "<span id=\"error_select_hora\" class=\"cyber-error-msg\" style=\"display:none;\"></span>" +
            "</div>" +
            
            "<!-- Barra de disponibilidad en vivo (se actualiza al cambiar fecha) -->" +
            "<div class=\"bg-cyber-grayDark p-4 rounded border border-gray-800 mb-6 flex flex-col sm:flex-row justify-between items-center gap-3\">" +
                "<div>" +
                    "<span class=\"text-xs text-gray-400 block font-bold\">ESTADO DE DISPONIBILIDAD PARA EL DÍA SELECCIONADO</span>" +
                    "<div class=\"flex items-center gap-2 mt-1\">" +
                        "<div class=\"capacity-bar-container w-32\">" +
                            "<div id=\"capacity_bar\" class=\"capacity-bar-fill\" style=\"width: 0%;\"></div>" +
                        "</div>" +
                        "<span id=\"capacity_text\" class=\"text-sm font-bold text-cyber-cyan\">0 / 30 Reservados</span>" +
                    "</div>" +
                "</div>" +
                "<div id=\"status_badge\"" +
                    " class=\"bg-green-900/40 text-green-400 border border-green-500/50 text-xs px-3 py-1.5 rounded font-bold uppercase tracking-wider\">" +
                    "Citas Disponibles" +
                "</div>" +
            "</div>" +
            
            "<!-- Selector de Servicios + Botón Agregar -->" +
            "<div class=\"mb-6\">" +
                "<label for=\"select_servicios\" class=\"block text-sm font-bold text-cyber-cyan uppercase tracking-wider mb-2\">" +
                    "<i class=\"fa-solid fa-wrench text-cyber-red mr-1\"></i> Agregar Servicios a tu Cita" +
                "</label>" +
                "<div class=\"flex gap-3\">" +
                    "<select id=\"select_servicios\" class=\"cyber-select-servicio\">" +
                        "<option value=\"\">-- Selecciona un servicio --</option>" +
                    "</select>" +
                    "<button type=\"button\" id=\"btn_agregar_servicio\" class=\"btn-agregar-servicio whitespace-nowrap\">" +
                        "<i class=\"fa-solid fa-plus mr-1\"></i> Agregar" +
                    "</button>" +
                "</div>" +
                "<span id=\"error_select_servicios\" class=\"cyber-error-msg\" style=\"display:none;\"></span>" +
            "</div>" +
            
            "<!-- Lista visible de servicios agregados -->" +
            "<div class=\"mb-6\">" +
                "<h4 class=\"text-xs font-bold text-gray-400 uppercase tracking-wider mb-2\">Servicios seleccionados:</h4>" +
                "<ul id=\"lista_servicios\"></ul>" +
                "<p id=\"mensaje_sin_servicios\" class=\"text-xs text-gray-500 italic\">Aún no has agregado ningún servicio.</p>" +
            "</div>" +
            
            "<!-- Display del total en tiempo real -->" +
            "<div class=\"mb-6\">" +
                "<div id=\"display_total\" class=\"total-display\">Total por servicios: $0.00</div>" +
            "</div>" +
            
            "<!-- Botón de envío del formulario -->" +
            "<button type=\"submit\" id=\"submit_btn\"" +
                " class=\"w-full cyber-btn-red text-white font-bold py-4 uppercase text-lg tracking-wider flex items-center justify-center gap-2\">" +
                "<i class=\"fa-solid fa-check-double\"></i> Confirmar Mi Reserva" +
            "</button>" +
        "</form>" +
        
        "<!-- Contenedor de confirmación (oculto por defecto, reemplaza todo el formulario al confirmar) -->" +
        "<div id=\"div_confirmacion\">" +
            "<div class=\"text-center py-8\">" +
                "<div class=\"w-16 h-16 bg-cyber-red text-white text-3xl rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-cyber-cyan\">" +
                    "<i class=\"fa-solid fa-check\"></i>" +
                "</div>" +
                "<h2 class=\"cyber-title text-2xl sm:text-3xl text-white mb-2\">¡RESERVA CONFIRMADA!</h2>" +
                "<p class=\"text-sm text-gray-300 mb-6\">Tu cita ha sido registrada exitosamente en el sistema.</p>" +
            "</div>" +
            
            "<!-- Detalles de la reserva guardada -->" +
            "<div class=\"bg-cyber-grayDark p-4 rounded text-left text-sm text-gray-300 mb-6 space-y-2 border border-gray-800\">" +
                "<div class=\"flex justify-between\">" +
                    "<span class=\"text-gray-400\">Cliente:</span>" +
                    "<span id=\"confirm_nombre\" class=\"font-bold text-white\"></span>" +
                "</div>" +
                "<div class=\"flex justify-between\">" +
                    "<span class=\"text-gray-400\">Teléfono:</span>" +
                    "<span id=\"confirm_telefono\" class=\"font-bold text-white\"></span>" +
                "</div>" +
                "<div class=\"flex justify-between\">" +
                    "<span class=\"text-gray-400\">Fecha:</span>" +
                    "<span id=\"confirm_fecha\" class=\"font-bold text-cyber-cyan\"></span>" +
                "</div>" +
                "<div class=\"flex justify-between\">" +
                    "<span class=\"text-gray-400\">Hora:</span>" +
                    "<span id=\"confirm_hora\" class=\"font-bold text-cyber-cyan\"></span>" +
                "</div>" +
                "<div class=\"border-t border-gray-700 pt-2 mt-2\">" +
                    "<span class=\"text-gray-400 block mb-1\">Servicios:</span>" +
                    "<ul id=\"confirm_servicios_lista\" class=\"space-y-1 pl-2\"></ul>" +
                "</div>" +
                "<div class=\"flex justify-between border-t border-gray-700 pt-2 mt-2\">" +
                    "<span class=\"text-gray-400\">Total:</span>" +
                    "<span id=\"confirm_total\" class=\"font-bold text-cyber-cyan text-lg\"></span>" +
                "</div>" +
                "<div class=\"flex justify-between\">" +
                    "<span class=\"text-gray-400\">Prioridad de Atención:</span>" +
                    "<span class=\"font-bold text-green-400\">ALTA (CON CITA)</span>" +
                "</div>" +
            "</div>" +
            
            "<!-- Nota sobre garantía según reglas del negocio -->" +
            "<p class=\"text-xs text-gray-400 text-center mb-6\">" +
                "<i class=\"fa-solid fa-shield-halved text-cyber-red mr-1\"></i>" +
                "Recuerda: Todas nuestras reparaciones tienen garantía de un año." +
            "</p>" +
            
            "<!-- Botón para agregar otra reserva (vuelve a mostrar el formulario vacío) -->" +
            "<button type=\"button\" id=\"btn_agregar_otra_reserva\"" +
                " class=\"w-full cyber-btn-blue text-white font-bold py-3 uppercase tracking-wider text-sm\">" +
                "<i class=\"fa-solid fa-plus mr-2\"></i> Agregar otra reserva" +
            "</button>" +
        "</div>";
    
    // Insertar el HTML generado dentro del contenedor del formulario
    contenedor.innerHTML = html_formulario;
}
/**
 * Función para poblar los <select> de Día, Mes, Año, Hora y Servicios.
 * Se llama después de generar el HTML del formulario.
 */
function poblar_selects() {
    // 1. Poblar Día (1-31)
    const select_dia = document.querySelector("#select_dia");
    if (select_dia) {
        for (let i = 1; i <= 31; i++) {
            const option = document.createElement("option");
            option.value = i;
            option.textContent = i < 10 ? "0" + i : i;
            select_dia.appendChild(option);
        }
    }
    
    // 2. Poblar Mes (1-12) usando nombres en español
    const select_mes = document.querySelector("#select_mes");
    if (select_mes) {
        for (let i = 1; i <= 12; i++) {
            const option = document.createElement("option");
            option.value = i;
            option.textContent = nombres_meses[i - 1];
            select_mes.appendChild(option);
        }
    }
    
    // 3. Poblar el <select> de servicios con nombre y precio
    const select_servicios = document.querySelector("#select_servicios");
    if (select_servicios) {
        servicios_disponibles.forEach(servicio => {
            const option = document.createElement("option");
            option.value = servicio.id;
            option.textContent = servicio.nombre + " - $" + servicio.precio.toFixed(2);
            select_servicios.appendChild(option);
        });
        
        // Agregar evento de cambio para actualizar la variable servicio_seleccionado_id
        select_servicios.addEventListener("change", function () {
            servicio_seleccionado_id = this.value;
            // Limpiar cualquier error inline previo
            limpiar_error_inline("select_servicios");
        });
    }
    
    // 4. Poblar las horas iniciales (todas disponibles al inicio)
    poblar_horas();
}


/**
 * Función para poblar el <select> de hora con tramos de 20 minutos.
 * IMPORTANTE: Excluye por completo las horas que ya están ocupadas
 * (según array_de_registro) para la fecha seleccionada. El usuario NO las ve.
 * Rango: desde 06:00 AM hasta 03:40 PM.
 */
function poblar_horas() {
    const select_hora = document.querySelector("#select_hora");
    if (!select_hora) return;
    
    // Obtener la fecha seleccionada actualmente (si existe)
    const dia = parseInt(document.querySelector("#select_dia")?.value) || null;
    const mes = parseInt(document.querySelector("#select_mes")?.value) || null;
    const anio = parseInt(document.querySelector("#select_anio")?.value) || null;
    
    // Guardar la hora previamente seleccionada para intentar conservarla si sigue disponible
    const hora_previa = select_hora.value;
    
    // Limpiar todas las opciones actuales excepto la primera (placeholder)
    select_hora.innerHTML = "<option value=\"\">-- Selecciona una hora --</option>";
    
    // Generar los tramos de 20 minutos desde las 6:00 hasta las 15:40
    let hora = HORA_APERTURA; // 6 (06:00 AM)
    let minuto = 0;
    
    while (hora < HORA_CIERRE) {
        // Formatear la hora en formato "HH:MM AM/PM"
        const ampm = hora < 12 ? "AM" : "PM";
        const hora_display = hora % 12 || 12; // Convertir 0 o 12 correctamente para formato 12h
        const hora_str = hora_display < 10 ? "0" + hora_display : hora_display;
        const minuto_str = minuto < 10 ? "0" + minuto : minuto;
        const hora_formateada = hora_str + ":" + minuto_str + " " + ampm;
        
        // Solo agregar la opción si NO está ocupada (el usuario no ve horas ocupadas)
        // Si no hay fecha completa seleccionada, asumir que todas están libres
        const esta_ocupada = (dia && mes && anio) ? hora_ocupada(dia, mes, anio, hora_formateada) : false;
        
        if (!esta_ocupada) {
            const option = document.createElement("option");
            option.value = hora_formateada;
            option.textContent = hora_formateada;
            select_hora.appendChild(option);
        }
        
        // Incrementar los minutos en 20 (intervalo entre citas)
        minuto += INTERVALO_MINUTOS;
        if (minuto >= 60) {
            minuto = 0;
            hora++;
        }
    }
    
    // Restaurar la hora previa si sigue existiendo como opción disponible
    if (hora_previa && Array.from(select_hora.options).some(o => o.value === hora_previa)) {
        select_hora.value = hora_previa;
    }
}
/**
 * Función para actualizar la barra de capacidad y el badge de estado
 * según la fecha seleccionada. Se ejecuta cada vez que cambia día, mes o año.
 * También repuebla las horas disponibles para esa fecha.
 */
function actualizar_capacidad_y_horas() {
    const dia = parseInt(document.querySelector("#select_dia")?.value) || null;
    const mes = parseInt(document.querySelector("#select_mes")?.value) || null;
    const anio = parseInt(document.querySelector("#select_anio")?.value) || null;
    
    // Contar cuántas citas hay para la fecha seleccionada
    let count = 0;
    if (dia && mes && anio) {
        count = array_de_registro.filter(cita => {
            return cita.fecha.dia === dia &&
                   cita.fecha.mes === mes &&
                   cita.fecha.anio === anio;
        }).length;
    }
    
    // Actualizar la barra de progreso (porcentaje de ocupación)
    const capacity_bar = document.querySelector("#capacity_bar");
    const capacity_text = document.querySelector("#capacity_text");
    const status_badge = document.querySelector("#status_badge");
    const submit_btn = document.querySelector("#submit_btn");
    
    if (capacity_bar && capacity_text) {
        const percentage = Math.min(100, Math.round((count / MAX_CLIENTES_POR_DIA) * 100));
        capacity_bar.style.width = percentage + "%";
        capacity_text.textContent = count + " / " + MAX_CLIENTES_POR_DIA + " Reservados";
    }
    
    // Cambiar el badge y deshabilitar el botón si el día está lleno
    if (status_badge && submit_btn) {
        if (count >= MAX_CLIENTES_POR_DIA) {
            status_badge.textContent = "Día Completo";
            status_badge.className = "bg-red-900/40 text-red-400 border border-red-500/50 text-xs px-3 py-1.5 rounded font-bold uppercase tracking-wider";
            submit_btn.disabled = true;
            submit_btn.classList.add("opacity-50", "cursor-not-allowed");
        } else {
            status_badge.textContent = "Citas Disponibles";
            status_badge.className = "bg-green-900/40 text-green-400 border border-green-500/50 text-xs px-3 py-1.5 rounded font-bold uppercase tracking-wider";
            submit_btn.disabled = false;
            submit_btn.classList.remove("opacity-50", "cursor-not-allowed");
        }
    }
    
    // Repoblar las horas excluyendo las ocupadas para esta fecha
    poblar_horas();
    
    // Actualizar el contador del sidebar "RESUMEN DEL DÍA"
    actualizar_contador_sidebar();
}


/**
 * Función para actualizar el widget "RESUMEN DEL DÍA" del sidebar.
 * Muestra cuántas citas se han registrado HOY en el sistema en tiempo real.
 */
function actualizar_contador_sidebar() {
    const hoy = new Date();
    const dia_hoy = hoy.getDate();
    const mes_hoy = hoy.getMonth() + 1;
    const anio_hoy = hoy.getFullYear();
    
    // Contar las reservas registradas para la fecha de hoy
    const citas_hoy = array_de_registro.filter(cita => {
        return cita.fecha.dia === dia_hoy &&
               cita.fecha.mes === mes_hoy &&
               cita.fecha.anio === anio_hoy;
    }).length;
    
    // Actualizar el texto del widget del sidebar
    const today_counter = document.querySelector("#today-counter");
    if (today_counter) {
        today_counter.textContent = citas_hoy + " / " + MAX_CLIENTES_POR_DIA;
    }
}
// --- VALIDACIÓN Y ENVÍO DEL FORMULARIO ---


/**
 * Función para validar todos los campos del formulario antes de enviar.
 * Usa mensajes inline con estilo cyber (texto rojo debajo del campo).
 * Retorna true si todo es válido, false si hay errores.
 * @returns {boolean} true si el formulario es válido
 */
function validar_formulario() {
    let es_valido = true;
    
    // 1. Validar Nombre: no puede estar vacío ni ser solo espacios
    const nombre_input = document.querySelector("#input_nombre");
    const nombre = nombre_input.value.trim();
    if (!nombre) {
        mostrar_error_inline("input_nombre", "Por favor, ingresa tu nombre de usuario.");
        es_valido = false;
    } else {
        limpiar_error_inline("input_nombre");
    }
    
    // 2. Validar Teléfono: no puede estar vacío
    const telefono_input = document.querySelector("#input_telefono");
    const telefono = telefono_input.value.trim();
    if (!telefono) {
        mostrar_error_inline("input_telefono", "Por favor, ingresa tu teléfono de contacto.");
        es_valido = false;
    } else {
        limpiar_error_inline("input_telefono");
    }


    // 3. Validar Fecha (Día, Mes, Año): deben estar completos y ser una fecha válida no pasada
    const dia = parseInt(document.querySelector("#select_dia").value);
    const mes = parseInt(document.querySelector("#select_mes").value);
    const anio = parseInt(document.querySelector("#select_anio").value);


    if (!dia || !mes || !anio) {
        mostrar_error_inline("select_dia", "Selecciona una fecha completa (Día, Mes y Año).");
        es_valido = false;
    } else if (!es_fecha_valida(dia, mes, anio)) {
        mostrar_error_inline("select_dia", "La fecha seleccionada es inválida o está en el pasado.");
        es_valido = false;
    } else if (!hay_cupo_disponible(dia, mes, anio)) {
        mostrar_error_inline("select_dia", "Lo sentimos, se alcanzó el límite de " + MAX_CLIENTES_POR_DIA + " clientes para ese día.");
        es_valido = false;
    } else {
        limpiar_error_inline("select_dia");
    }


    // 4. Validar Hora: debe estar seleccionada, dentro del horario y no ocupada
    const hora_select = document.querySelector("#select_hora");
    const hora = hora_select.value;


    if (!hora) {
        mostrar_error_inline("select_hora", "Por favor, selecciona una hora.");
        es_valido = false;
    } else if (!hora_en_horario(hora)) {
        mostrar_error_inline("select_hora", "La hora está fuera del horario de atención (06:00 AM - 03:40 PM).");
        es_valido = false;
    } else if (dia && mes && anio && hora_ocupada(dia, mes, anio, hora)) {
        mostrar_error_inline("select_hora", "Esta hora ya fue reservada. Selecciona otra.");
        es_valido = false;
    } else {
        limpiar_error_inline("select_hora");
    }


    // 5. Validar Servicios: la lista visible debe tener al menos un servicio
    const lista_servicios = document.querySelector("#lista_servicios");
    if (lista_servicios.children.length === 0) {
        mostrar_error_inline("select_servicios", "Agrega al menos un servicio a tu cita.");
        es_valido = false;
    } else {
        limpiar_error_inline("select_servicios");
    }


    return es_valido;
}


/**
 * Función principal que maneja el envío del formulario.
 * Valida los datos, crea el objeto de reserva, lo guarda en array_de_registro
 * y muestra la pantalla de confirmación.
 * @param {Event} event - Evento de submit del formulario
 */
function enviar_formulario(event) {
    // Prevenir el comportamiento por defecto del formulario (recargar la página)
    event.preventDefault();


    // Validar todos los campos antes de proceder
    if (!validar_formulario()) {
        return;
    }


    // Recolectar los datos del formulario
    const nombre = document.querySelector("#input_nombre").value.trim();
    const telefono = document.querySelector("#input_telefono").value.trim();
    const dia = parseInt(document.querySelector("#select_dia").value);
    const mes = parseInt(document.querySelector("#select_mes").value);
    const anio = parseInt(document.querySelector("#select_anio").value);
    const hora = document.querySelector("#select_hora").value;


    // Recolectar los servicios agregados desde la lista visible
    const lista_servicios = document.querySelector("#lista_servicios");
    const servicios_en_cita = Array.from(lista_servicios.children).map(li => ({
        id: li.dataset.id,
        nombre: obtener_nombre_servicio(li.dataset.id),
        precio: obtener_precio_servicio(li.dataset.id)
    }));


    // Crear el objeto de reserva con todos los datos del cliente
    const reserva = {
        id: generar_id_unico(),
        nombre: nombre,
        telefono: telefono,
        fecha: { dia, mes, anio },
        hora: hora,
        servicios: servicios_en_cita,
        total: total_por_servicios,
        fecha_creacion: new Date().toISOString()
    };


    // Guardar la reserva en el array_de_registro (fuente de verdad del sistema)
    array_de_registro.push(reserva);


    // Mostrar la pantalla de confirmación con los detalles de la reserva
    mostrar_resena_confirmada(reserva);


    // Refrescar la capacidad del día y las horas disponibles
    actualizar_capacidad_y_horas();
}
/**
 * Función para mostrar la pantalla de "Reserva Confirmada".
 * Oculta el formulario completo y rellena el div de confirmación con los datos.
 * @param {Object} reserva - Objeto de reserva recién guardado
 */
function mostrar_resena_confirmada(reserva) {
    // Ocultar el formulario completamente
    const formulario = document.querySelector("#formulario_cita");
    if (formulario) formulario.style.display = "none";


    // Mostrar el contenedor de confirmación
    const div_confirmacion = document.querySelector("#div_confirmacion");
    if (div_confirmacion) div_confirmacion.style.display = "block";


    // Rellenar los datos del cliente en la confirmación
    document.querySelector("#confirm_nombre").textContent = reserva.nombre;
    document.querySelector("#confirm_telefono").textContent = reserva.telefono;
    document.querySelector("#confirm_fecha").textContent = formatear_fecha(reserva.fecha.dia, reserva.fecha.mes, reserva.fecha.anio);
    document.querySelector("#confirm_hora").textContent = reserva.hora;
    document.querySelector("#confirm_total").textContent = "$" + reserva.total.toFixed(2);


    // Construir la lista de servicios en la confirmación
    const lista_confirmacion = document.querySelector("#confirm_servicios_lista");
    lista_confirmacion.innerHTML = "";
    reserva.servicios.forEach(s => {
        const li = document.createElement("li");
        li.className = "flex justify-between text-gray-300";
        li.innerHTML = "<span>" + s.nombre + "</span><span class=\"text-cyber-cyan font-bold\">$" + s.precio.toFixed(2) + "</span>";
        lista_confirmacion.appendChild(li);
    });


    // Conectar el botón "Agregar otra reserva" con la función de reseteo
    const btn_otra = document.querySelector("#btn_agregar_otra_reserva");
    if (btn_otra) {
        btn_otra.onclick = resetear_formulario;
    }
}


/**
 * Función para resetear el formulario y volver a mostrarlo vacío.
 * Limpia todos los campos, la lista de servicios y el total.
 */
function resetear_formulario() {
    // Limpiar la lista visible de servicios
    const lista_servicios = document.querySelector("#lista_servicios");
    if (lista_servicios) lista_servicios.innerHTML = "";


    // Resetear el total acumulado a cero
    total_por_servicios = 0;
    actualizar_display_total();


    // Resetear el select de servicios y su variable asociada
    const select_servicios = document.querySelector("#select_servicios");
    if (select_servicios) select_servicios.value = "";
    servicio_seleccionado_id = null;


    // Limpiar los inputs de texto
    document.querySelector("#input_nombre").value = "";
    document.querySelector("#input_telefono").value = "";


    // Resetear los selects de fecha y hora
    document.querySelector("#select_dia").selectedIndex = 0;
    document.querySelector("#select_mes").selectedIndex = 0;
    document.querySelector("#select_anio").selectedIndex = 0;


    // Volver a poblar todas las horas (ahora sin filtrar fecha específica)
    poblar_horas();


    // Limpiar cualquier mensaje de error inline pendiente
    ["input_nombre", "input_telefono", "select_dia", "select_mes", "select_anio", "select_hora", "select_servicios"]
        .forEach(id => limpiar_error_inline(id));


    // Ocultar la confirmación y mostrar el formulario de nuevo
    document.querySelector("#div_confirmacion").style.display = "none";
    document.querySelector("#formulario_cita").style.display = "block";


    // Actualizar la barra de capacidad al estado inicial
    actualizar_capacidad_y_horas();
}
// --- INICIALIZACIÓN ---


/**
 * Función que se ejecuta cuando el DOM está completamente cargado.
 * Orquesta la generación del formulario, la carga de los selects,
 * la conexión de eventos y las funciones auxiliares del sitio.
 */
document.addEventListener("DOMContentLoaded", function () {
    // 1. Establecer el año dinámico en el footer
    const year_span = document.querySelector("#year-span");
    if (year_span) year_span.textContent = new Date().getFullYear();


    // 2. Configurar el menú móvil (toggle de visibilidad)
    const mobileMenuBtn = document.querySelector("#mobile-menu-btn");
    const mobileMenu = document.querySelector("#mobile-menu");
    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener("click", () => mobileMenu.classList.toggle("hidden"));
    }


    // Cerrar el menú móvil al hacer clic en un enlace
    document.querySelectorAll(".mobile-link").forEach(link => {
        link.addEventListener("click", () => {
            if (mobileMenu) mobileMenu.classList.add("hidden");
        });
    });


    // 3. Generar el HTML del formulario dentro del contenedor
    generar_formulario_cita();


    // 4. Poblar los <select> de Día, Mes, Hora y Servicios
    poblar_selects();


    // 5. Conectar el evento de cambio en los selects de fecha para refrescar capacidad y horas
    ["select_dia", "select_mes", "select_anio"].forEach(id => {
        const campo = document.querySelector("#" + id);
        if (campo) campo.addEventListener("change", actualizar_capacidad_y_horas);
    });


    // 6. Conectar el botón "Agregar Servicio"
    const btn_agregar = document.querySelector("#btn_agregar_servicio");
    if (btn_agregar) btn_agregar.addEventListener("click", agregar_servicio);


    // 7. Conectar el evento de envío del formulario
    const formulario = document.querySelector("#formulario_cita");
    if (formulario) formulario.addEventListener("submit", enviar_formulario);


    // 8. Inicializar el contador del sidebar
    actualizar_contador_sidebar();
});