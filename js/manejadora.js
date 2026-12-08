const API_URL = "https://api-figuritas.onrender.com";

let paginaActual = 1;
let totalPaginas = 1;
let idActual = "";

window.addEventListener("DOMContentLoaded", () => {
    // 1. Cargar el listado inicial
    cargarFiguritas();

    // 2. Eventos de la tarjeta y formulario
    document.querySelector("#fileImagen").addEventListener("change", mostrarPreview);
    document.querySelector("#btnGuardar").addEventListener("click", guardarFigurita);
    document.querySelector("#btnModificar").addEventListener("click", modificarFigurita);
    document.querySelector("#btnEliminar").addEventListener("click", eliminarFigurita);
    
    // Punto 4: Botón Limpiar
    document.querySelector("#btnLimpiar").addEventListener("click", limpiarFormulario);

    // Punto 4: Botones Filtros y Promedio
    document.querySelector("#btnFiltros").addEventListener("click", filtrarPorNombre);
    document.querySelector("#btnPromedio").addEventListener("click", mostrarPromedioPrecios);
});
 
async function cargarFiguritas(pagina = 1) {
    try {
        const respuesta = await pedir(API_URL + "/figuritas?page=" + pagina + "&per_page=5");
        const resultado = await respuesta.json();

        paginaActual = resultado.page;
        totalPaginas = resultado.total_pages;

        mostrarFiguritas(resultado.data);
        mostrarPaginacion();

    } catch (error) {
        alert("Ocurrió un error al obtener las figuritas.");
    }
}
 
function mostrarFiguritas(figuritas) {
    const contenedor = document.querySelector("#contenedorFiguritas");
    contenedor.innerHTML = "";
 
    figuritas.forEach((figurita) => {
        const tarjeta = document.createElement("article");
        tarjeta.setAttribute("class", "figurita-mini");
 
        const imagen = document.createElement("img");
        // La API manda una ruta relativa (uploads/messi.jpg), hay que agregarle la URL base
        imagen.setAttribute("src", API_URL + "/" + figurita.imagen);
        imagen.setAttribute("alt", figurita.nombre);
 
        const datos = document.createElement("div");
 
        const nombre = document.createElement("h3");
        nombre.innerHTML = figurita.nombre;
 
        const pais = document.createElement("p");
        pais.innerHTML = figurita.pais;
 
        const precio = document.createElement("span");
        precio.innerHTML = "$ " + figurita.precio;
 
        datos.appendChild(nombre);
        datos.appendChild(pais);
        datos.appendChild(precio);
 
        tarjeta.appendChild(imagen);
        tarjeta.appendChild(datos);

        tarjeta.addEventListener("click", () => {
            traerFigurita(figurita._id);
        })
        contenedor.appendChild(tarjeta);
    });
}
 
function leerFoto(archivo) {
    return new Promise((resolve) => {
        const lector = new FileReader();
        lector.onload = () => resolve(lector.result);
        lector.readAsDataURL(archivo);
    });
}
 
async function mostrarPreview() {
    const archivo = document.querySelector("#fileImagen").files[0];
 
    if (archivo) {
        const foto = await leerFoto(archivo);
        document.querySelector("#previewImagen").setAttribute("src", foto);
    }
}
 
async function guardarFigurita() {
    if (!validarFormulario(false)) {
        return;
    }

    const nombre = document.querySelector("#txtNombre").value;
    const pais = document.querySelector("#selectPais").value;
    const precio = document.querySelector("#txtPrecio").value;
    const archivo = document.querySelector("#fileImagen").files[0];
 
    // Como hay un archivo se usa FormData 
    const formData = new FormData();
    formData.append("nombre", nombre);
    formData.append("pais", pais);
    formData.append("precio", precio);
    if (archivo) {
        formData.append("imagen", archivo);
    }
 
    try {
        const respuesta = await pedir(API_URL + "/figuritas", {
            method: "POST",
            body: formData
        });
 
        if (!respuesta.ok) {
            alert("No se pudo agregar la figurita.");
            return;
        }
 
        cargarFiguritas();
        limpiarFormulario();
 
    } catch (error) {
        alert("Ocurrió un error al agregar la figurita.");
    }
}


async function traerFigurita(id) {
    try {
        const respuesta = await pedir(API_URL + "/figuritas/" + id);

        if (!respuesta.ok) {
            alert("No se pudo obtener la figurita.");
            return;
        }

        const figurita = await respuesta.json();
        idActual = figurita._id;
        limpiarErrores();
        // Los últimos 6 dígitos del _id van arriba de la card
        document.querySelector(".figurita-numero").innerHTML = "#" + figurita._id.slice(-6);
        document.querySelector("#txtNombre").value = figurita.nombre;
        document.querySelector("#selectPais").value = figurita.pais;
        document.querySelector("#txtPrecio").value = figurita.precio;
        document.querySelector("#previewImagen").setAttribute("src", API_URL + "/" + figurita.imagen);

        // Se vacía el input de archivo para que no quede una foto elegida de antes
        document.querySelector("#fileImagen").value = "";

    } catch (error) {
        alert("Ocurrió un error al obtener la figurita.");
    }
}

function mostrarPaginacion() {
    const paginacion = document.querySelector(".paginacion");
    paginacion.innerHTML = "";

    const btnAnterior = document.createElement("button");
    btnAnterior.innerHTML = "◀";
    btnAnterior.disabled = paginaActual <= 1;
    btnAnterior.addEventListener("click", () => {
        cargarFiguritas(paginaActual - 1);
    });

    const texto = document.createElement("span");
    texto.innerHTML = "Página " + paginaActual + " de " + totalPaginas;

    const btnSiguiente = document.createElement("button");
    btnSiguiente.innerHTML = "▶";
    btnSiguiente.disabled = paginaActual >= totalPaginas;
    btnSiguiente.addEventListener("click", () => {
        cargarFiguritas(paginaActual + 1);
    });

    paginacion.appendChild(btnAnterior);
    paginacion.appendChild(texto);
    paginacion.appendChild(btnSiguiente);
}

async function modificarFigurita() {
    if (idActual === "") {
        alert("Primero seleccioná una figurita del listado.");
        return;
    }
    if (!validarFormulario(true)) {
        return;
    }

    const nombre = document.querySelector("#txtNombre").value;
    const pais = document.querySelector("#selectPais").value;
    const precio = document.querySelector("#txtPrecio").value;
    const archivo = document.querySelector("#fileImagen").files[0];

    const formData = new FormData();
    formData.append("nombre", nombre);
    formData.append("pais", pais);
    formData.append("precio", precio);
    // Solo se manda la imagen si eligió una nueva
    if (archivo) {
        formData.append("imagen", archivo);
    }

    try {
        const respuesta = await pedir(API_URL + "/figuritas/" + idActual, {
            method: "PUT",
            body: formData
        });

        if (!respuesta.ok) {
            alert("No se pudo modificar la figurita.");
            return;
        }

        cargarFiguritas(paginaActual);
        limpiarFormulario();
    } catch (error) {
        alert("Ocurrió un error al modificar la figurita.");
    }
}

async function eliminarFigurita() {
    if (idActual === "") {
        alert("Primero seleccioná una figurita del listado.");
        return;
    }

    const nombre = document.querySelector("#txtNombre").value;
    const pais = document.querySelector("#selectPais").value;

    const confirmar = confirm(
        "La figurita con:" + "\n" +
        " Nombre: " + nombre + "\n" +
        " País: " + pais + "\n" +
        " será eliminada. ¿Desea continuar?"
    );
    if (!confirmar) {
        return;
    }

    try {
        const respuesta = await pedir(API_URL + "/figuritas/" + idActual, {
            method: "DELETE"
        });

        if (!respuesta.ok) {
            alert("No se pudo eliminar la figurita.");
            return;
        }

        idActual = "";
        cargarFiguritas(paginaActual);
        limpiarFormulario();
    } catch (error) {
        alert("Ocurrió un error al eliminar la figurita.");
    }
}

function mostrarError(idCampo, mensaje) {
    document.querySelector("#" + idCampo).classList.add("campo-error");
    document.querySelector("#error-" + idCampo).innerHTML = mensaje;
}

function limpiarErrores() {
    const campos = ["txtNombre", "selectPais", "txtPrecio", "fileImagen"];

    campos.forEach((campo) => {
        document.querySelector("#" + campo).classList.remove("campo-error");
        document.querySelector("#error-" + campo).innerHTML = "";
    });
}

function validarFormulario(esModificacion) {
    limpiarErrores();
    let valido = true;

    const nombre = document.querySelector("#txtNombre").value;
    const pais = document.querySelector("#selectPais").value;
    const precio = document.querySelector("#txtPrecio").value;
    const archivo = document.querySelector("#fileImagen").files[0];

    if (nombre.trim() === "") {
        mostrarError("txtNombre", "El nombre es requerido");
        valido = false;
    }

    if (pais === "---") {
        mostrarError("selectPais", "Debe seleccionar un país válido");
        valido = false;
    }

    if (precio.trim() === "") {
    mostrarError("txtPrecio", "El precio es requerido");
        valido = false;
    } else if (
        !Number.isFinite(Number(precio)) ||
        Number(precio) < 1500 ||
        Number(precio) > 10000
    ) {
        mostrarError("txtPrecio", "El precio debe ser numérico y estar entre 1500 y 10000");
        valido = false;
    }

    // Al agregar la imagen es obligatoria. Al modificar no, porque la figurita ya tiene una
    if (!archivo && !esModificacion) {
        mostrarError("fileImagen", "La imagen es requerida");
        valido = false;
    } else if (archivo) {
        const extension = archivo.name.split(".").pop().toLowerCase();
        const permitidas = ["png", "jpg", "jpeg", "jfif", "webp"];

        if (!permitidas.includes(extension)) {
            mostrarError("fileImagen", "Debes seleccionar una imagen válida (png, jpg, jpeg, jfif o webp)");
            valido = false;
        }
    }

    return valido;
}


function mostrarSpinner() {
    const spinner = document.querySelector("#spinner");
    if (spinner) spinner.classList.remove("d-none");
}

function ocultarSpinner() {
    const spinner = document.querySelector("#spinner");
    if (spinner) spinner.classList.add("d-none");
}

async function pedir(url, opciones) {
    mostrarSpinner();
    try {
        const respuesta = await fetch(url, opciones);
        return respuesta;
    } finally {
        ocultarSpinner();
    }
}
function limpiarFormulario() {
    idActual = "";
    document.querySelector("#txtNombre").value = "";
    document.querySelector("#selectPais").value = "---";
    document.querySelector("#txtPrecio").value = "";
    document.querySelector("#fileImagen").value = "";
    document.querySelector("#previewImagen").setAttribute("src", "./img/copa.jpg");
    document.querySelector(".figurita-numero").innerHTML = "#001";
    limpiarErrores();
}

async function filtrarPorNombre() {
    const nombreFiltro = document.querySelector("#txtNombre").value.trim().toLowerCase();

    if (nombreFiltro === "") {
        alert("Ingrese un nombre en el campo Nombre para filtrar.");
        return;
    }

    try {
        const respuesta = await pedir(API_URL + "/figuritas");
        const resultado = await respuesta.json();
        const lista = resultado.data ? resultado.data : resultado;

        const filtradas = lista.filter(fig => fig.nombre.toLowerCase().includes(nombreFiltro));

        if (filtradas.length === 0) {
            alert("No se encontraron figuritas con ese nombre.");
            return;
        }

        mostrarFiguritas(filtradas);
        limpiarFormulario();
    } catch (error) {
        alert("Ocurrió un error al filtrar.");
    }
}

async function mostrarPromedioPrecios() {
    try {
        const respuesta = await pedir(API_URL + "/figuritas");
        const resultado = await respuesta.json();
        const lista = resultado.data ? resultado.data : resultado;

        if (lista.length === 0) {
            alert("No hay figuritas para calcular el promedio.");
            return;
        }

        let suma = 0;
        lista.forEach(fig => {
            suma += Number(fig.precio);
        });

        const promedio = suma / lista.length;
        alert("El precio promedio de todas las figuritas es: $" + promedio.toFixed(2));
        limpiarFormulario();
    } catch (error) {
        alert("Ocurrió un error al calcular el promedio.");
    }
}