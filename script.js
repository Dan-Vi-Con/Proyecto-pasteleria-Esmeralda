/* Pastelería Esmeralda — modo noche y menú móvil.
   Incluir en TODAS las páginas con:  <script src="script.js"></script>  (dentro de <head>) */
(function () {
  var CLAVE = "tema-pasteleria";
  var raiz = document.documentElement;

  function temaGuardado() {
    try { return localStorage.getItem(CLAVE); } catch (e) { return null; }
  }
  function guardarTema(valor) {
    try { localStorage.setItem(CLAVE, valor); } catch (e) {}
  }

  // 1) Aplicar el tema antes de pintar la página (evita el parpadeo)
  var inicial = temaGuardado() ||
    (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  raiz.setAttribute("data-theme", inicial);

  var LUNA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var SOL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

  document.addEventListener("DOMContentLoaded", function () {
    var barra = document.querySelector(".sidebar");
    if (!barra) return;

    // 2) Botón de modo noche
    var btnTema = document.createElement("button");
    btnTema.type = "button";
    btnTema.className = "btn-tema";
    barra.appendChild(btnTema);

    function pintarBoton() {
      var oscuro = raiz.getAttribute("data-theme") === "dark";
      btnTema.innerHTML = (oscuro ? SOL : LUNA) + "<span>" + (oscuro ? "Modo día" : "Modo noche") + "</span>";
      btnTema.setAttribute("aria-label", oscuro ? "Cambiar a modo día" : "Cambiar a modo noche");
      btnTema.setAttribute("aria-pressed", oscuro ? "true" : "false");
    }
    pintarBoton();

    btnTema.addEventListener("click", function () {
      var nuevo = raiz.getAttribute("data-theme") === "dark" ? "light" : "dark";
      raiz.setAttribute("data-theme", nuevo);
      guardarTema(nuevo);
      pintarBoton();
    });

    // 3) Botón de menú (solo se ve en móvil)
    var btnMenu = document.createElement("button");
    btnMenu.type = "button";
    btnMenu.className = "btn-menu";
    btnMenu.textContent = "Menú";
    btnMenu.setAttribute("aria-expanded", "false");
    barra.appendChild(btnMenu);

    btnMenu.addEventListener("click", function () {
      var abierto = barra.classList.toggle("abierto");
      btnMenu.setAttribute("aria-expanded", abierto ? "true" : "false");
    });

    // 4) Marcar la página actual en el menú
    var actual = decodeURIComponent(location.pathname.split("/").pop() || "index.html");
    document.querySelectorAll(".sidebar-nav > ul > li > a").forEach(function (a) {
      var destino = decodeURIComponent((a.getAttribute("href") || "").split("#")[0]);
      if (destino === actual) a.classList.add("active");
    });
  });
})();

/* ===== Login improvisado + paneles (demo: todo se guarda en el navegador) ===== */
(function () {
  var K = { ses: "pe-sesion", inv: "pe-inventario", ped: "pe-pedidos", car: "pe-carrito" };
  var USUARIOS = [
    { u: "Admin", p: "456123", rol: "admin", n: "Administrador" },
    { u: "Cliente", p: "123456", rol: "cliente", n: "Cliente" }
  ];
  var INV0 = [["Harina","kg",40,15],["Azúcar","kg",25,10],["Mantequilla","kg",8,10],["Huevos","unid",120,60],
              ["Chocolate","kg",6,5],["Leche","L",30,12],["Levadura","kg",2,3],["Frutillas","kg",5,4]]
    .map(function (a) { return { n: a[0], u: a[1], s: a[2], m: a[3] }; });
  var ses, carrito = {}, filtro = "todos", cupon = 0, nota = "";

  function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(s) { return document.querySelector(s); }
  function inv() { return get(K.inv, INV0); }
  function peds() { return get(K.ped, []); }

  function anunciar(msg) { var a = document.getElementById("tabla-aviso"); if (!a) return; a.textContent = ""; setTimeout(function () { a.textContent = msg; }, 60); }

  var tt;
  function toast(msg) {
    var t = $(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("ver");
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("ver"); }, 2600);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var barra = $(".sidebar"); if (!barra) return;
    ses = get(K.ses, null); if (ses && ses.rol === "cliente") carrito = get(K.car, {});

    // Ventana de inicio de sesión
    var dlg = document.createElement("dialog"); dlg.id = "login";
    dlg.innerHTML = '<form class="login-form" novalidate><button type="button" class="cerrar" aria-label="Cerrar">×</button>' +
      '<h2>Bienvenido a la pastelería</h2>' +
      '<div class="roles"><label><input type="radio" name="rol" value="cliente" checked><span>Cliente</span></label>' +
      '<label><input type="radio" name="rol" value="admin"><span>Administrador</span></label></div>' +
      '<label>Usuario<input type="text" name="u" autocomplete="username"></label>' +
      '<label>Contraseña<input type="password" name="p" autocomplete="current-password"></label>' +
      '<p class="err" role="alert"></p><button class="btn btn-primario" type="submit">Entrar</button>' +
      '<p class="pista"></p></form>';
    document.body.appendChild(dlg);
    var form = dlg.querySelector("form");
    function pista() {
      var r = form.rol.value;
      form.querySelector(".pista").textContent = "Demo: " + (r === "admin" ? "Admin / 456123" : "Cliente / 123456");
    }
    pista();
    form.addEventListener("change", pista);
    dlg.querySelector(".cerrar").addEventListener("click", function () { dlg.close(); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var u = form.u.value.trim(), p = form.p.value, r = form.rol.value;
      var ok = USUARIOS.filter(function (x) { return x.u.toLowerCase() === u.toLowerCase() && x.p === p && x.rol === r; })[0];
      if (!ok) { form.querySelector(".err").textContent = "Usuario o contraseña incorrectos para este perfil."; return; }
      ses = { u: ok.u, rol: ok.rol, n: ok.n }; set(K.ses, ses); if (ok.rol === "cliente") carrito = get(K.car, {});
      form.reset(); form.querySelector(".err").textContent = ""; pista(); dlg.close();
      toast("¡Hola, " + ses.n + "!"); pintar();
      var dest = $(ses.rol === "admin" ? "#panel-admin" : "#panel-cliente");
      if (dest) dest.scrollIntoView({ behavior: "smooth" });
    });
    function abrir() { dlg.showModal(); }

    // Zona de sesión en la barra
    var zona = document.createElement("div"); zona.className = "sesion";
    barra.insertBefore(zona, barra.querySelector(".btn-tema"));
    function pintarSesion() {
      if (!ses) { zona.innerHTML = '<button type="button" class="btn-login">Iniciar sesión</button>'; return; }
      zona.innerHTML = '<span class="nombre">' + esc(ses.n) + " · " + (ses.rol === "admin" ? "Admin" : "Cliente") +
        '</span><button type="button" class="btn-salir">Salir</button>';
    }

    var car = document.createElement("dialog"); car.id = "carrito"; car.setAttribute("aria-labelledby", "car-titulo");
    car.innerHTML = '<div class="car-cab"><h2 id="car-titulo">Mi pedido</h2><button type="button" class="cerrar-car" aria-label="Cerrar">×</button></div><div id="car-cuerpo"></div>';
    document.body.appendChild(car);
    var fab = document.createElement("button"); fab.type = "button"; fab.className = "fab-pedido"; fab.hidden = true; document.body.appendChild(fab);
    function abrirCarrito() { paso = 1; rCarrito(); if (!car.open) car.showModal(); }
    fab.addEventListener("click", abrirCarrito);
    car.addEventListener("click", function (e) { if (e.target === car || e.target.closest(".cerrar-car")) car.close(); });

    // Catálogo
    function pintarProductos() {
      document.querySelectorAll(".producto[data-nombre] .btn-pedir").forEach(function (b) {
        b.textContent = ses && ses.rol === "cliente" ? "Agregar al pedido" : ses ? "Solo clientes pueden pedir" : "Inicia sesión para pedir";
      });
    }
    function pintarDespensa() {
      var el = $("#despensa-lista"); if (!el) return;
      el.innerHTML = inv().map(function (x) {
        var pct = Math.min(100, Math.round(x.s / Math.max(1, x.m * 3) * 100));
        return '<div class="d-fila' + (x.s < x.m ? " bajo" : "") + '"><span>' + esc(x.n) + '</span><div class="barra"><i data-w="' + pct + '"></i></div><small>' + x.s + " " + esc(x.u) + (x.s < x.m ? " · bajo" : "") + "</small></div>";
      }).join("");
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        el.querySelectorAll("i").forEach(function (i) { i.style.width = i.dataset.w + "%"; });
      }); });
    }
    var ESTADOS = ["Pendiente", "En preparación", "Listo", "Entregado"];
    var paso = 1, ultimo = null, datos = { tipo: "recojo", fecha: "", hora: "", dir: "", tel: "", pago: "Efectivo" };
    function bs(n) { return "Bs. " + n.toFixed(2); }
    function totales() {
      var s = 0, n = 0; Object.keys(carrito).forEach(function (k) { s += carrito[k].c * carrito[k].p; n += carrito[k].c; });
      var d = cupon ? s * cupon : 0, e = datos.tipo === "delivery" && s - d > 0 && s - d < 100 ? 10 : 0;
      return { s: s, d: d, e: e, t: s - d + e, n: n };
    }
    function linea(estado) {
      var i = ESTADOS.indexOf(estado);
      return '<ol class="linea" aria-label="Estado del pedido">' + ESTADOS.map(function (e, k) {
        return '<li class="' + (k < i ? "hecho" : k === i ? "actual" : "") + '"' + (k === i ? ' aria-current="step"' : "") + ">" + e + "</li>";
      }).join("") + "</ol>";
    }
    function resumen(T) {
      return '<dl class="resumen"><div><dt>Subtotal</dt><dd>' + bs(T.s) + "</dd></div>" +
        (T.d ? "<div><dt>Cupón DULCE10</dt><dd>− " + bs(T.d) + "</dd></div>" : "") +
        (datos.tipo === "delivery" ? "<div><dt>Envío</dt><dd>" + (T.e ? bs(T.e) : "Gratis") + "</dd></div>" : "") +
        '<div class="tot"><dt>Total</dt><dd>' + bs(T.t) + "</dd></div></dl>";
    }
    function rad(n, v, t, sel) { return '<label class="opc"><input type="radio" name="' + n + '" value="' + v + '"' + (sel === v ? " checked" : "") + "><span>" + t + "</span></label>"; }
    function rCarrito() {
      var el = $("#car-cuerpo"); if (!el) return;
      var ks = Object.keys(carrito), T = totales(), h = '<ol class="pasos-car">' + ["Pedido", "Entrega y pago", "Listo"].map(function (t, k) {
        return '<li class="' + (k + 1 === paso ? "act" : k + 1 < paso ? "ok" : "") + '"' + (k + 1 === paso ? ' aria-current="step"' : "") + ">" + t + "</li>";
      }).join("") + "</ol>";
      if (paso === 3 && ultimo) {
        h += '<div class="exito"><div class="check" aria-hidden="true">✓</div><h3>¡Pedido confirmado!</h3><p>Tu número de pedido es <b>' + esc(ultimo.num) + "</b>.</p><p>" +
          (ultimo.tipo === "delivery" ? "Lo llevamos a " + esc(ultimo.dir) : "Te esperamos en la tienda") + " el " + esc(ultimo.ent) + " a las " + esc(ultimo.hora) + ".</p>" + linea("Pendiente") +
          '<div class="acciones"><button type="button" class="btn btn-primario" data-ir="#panel-cliente">Ver mis pedidos</button><button type="button" class="btn btn-secundario" data-ir="#productos">Seguir comprando</button></div></div>';
      } else if (!ks.length) {
        h += '<div class="vacio"><p>Tu pedido está vacío. Elige algo rico del catálogo.</p><button type="button" class="btn btn-primario" data-ir="#productos">Ver el catálogo</button></div>';
      } else if (paso === 1) {
        h += '<ul class="lista car-lista">' + ks.map(function (k) {
          var it = carrito[k], n = esc(k);
          return '<li><div><b>' + n + "</b><br><small>" + bs(it.p) + ' c/u</small></div><span class="cant"><button type="button" data-q="' + n + '" data-d="-1" aria-label="Quitar uno de ' + n +
            '">−</button><output aria-label="Cantidad de ' + n + '">' + it.c + '</output><button type="button" data-q="' + n + '" data-d="1" aria-label="Agregar uno de ' + n + '">+</button></span><b>' + bs(it.c * it.p) + "</b></li>";
        }).join("") + '</ul><div class="form-fila"><input id="cupon" aria-label="Código de cupón" placeholder="Código de cupón" value="' + (cupon ? "DULCE10" : "") + '"><button type="button" class="btn btn-secundario" data-cupon>Aplicar</button></div>' +
          resumen(T) + '<button type="button" class="btn btn-primario ancho" data-paso="2">Continuar con la entrega</button>';
      } else {
        var d = datos, hoy = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        h += '<form id="form-entrega" class="entrega"><fieldset><legend>¿Cómo lo recibes?</legend>' + rad("tipo", "recojo", "Recojo en tienda · gratis", d.tipo) +
          rad("tipo", "delivery", "Delivery · Bs. 10 (gratis desde Bs. 100)", d.tipo) + "</fieldset>" +
          '<div class="dos"><label>Fecha<input type="date" name="fecha" required min="' + hoy + '" value="' + d.fecha + '"></label><label>Hora<input type="time" name="hora" required min="08:00" max="19:00" value="' + d.hora + '"></label></div>' +
          (d.tipo === "delivery" ? '<label>Dirección de entrega<input name="dir" required autocomplete="street-address" value="' + esc(d.dir) + '"></label>' : "") +
          '<label>Teléfono de contacto<input type="tel" name="tel" required inputmode="numeric" pattern="[0-9]{7,8}" title="7 u 8 dígitos" autocomplete="tel" value="' + esc(d.tel) + '"></label>' +
          "<fieldset><legend>Forma de pago</legend>" + ["Efectivo", "QR", "Tarjeta"].map(function (p) { return rad("pago", p, p, d.pago); }).join("") + "</fieldset>" +
          '<label>Nota (dedicatoria, alergias)<textarea name="nota" rows="2">' + esc(nota) + "</textarea></label>" + resumen(T) +
          '<div class="acciones"><button type="button" class="btn btn-secundario" data-paso="1">← Volver</button><button type="submit" class="btn btn-primario">Confirmar pedido</button></div></form>';
      }
      el.innerHTML = h;
    }
    function pintarCliente() {
      var esCli = ses && ses.rol === "cliente", T = totales();
      fab.hidden = !esCli;
      fab.innerHTML = 'Mi pedido <b>' + T.n + "</b> · " + bs(T.s - T.d);
      fab.setAttribute("aria-label", "Abrir mi pedido: " + T.n + " productos, " + bs(T.s - T.d));
      if (esCli) set(K.car, carrito);
      document.querySelectorAll(".producto[data-nombre]").forEach(function (c) {
        var q = carrito[c.dataset.nombre], m = c.querySelector(".media"), bd = m.querySelector(".badge-cant");
        if (!bd) { bd = document.createElement("span"); bd.className = "badge-cant"; m.appendChild(bd); }
        bd.textContent = q ? "× " + q.c + " en tu pedido" : ""; c.classList.toggle("en-carrito", !!q);
      });
      rCarrito();
      var p = $("#panel-cliente"); if (!p) return;
      p.hidden = !esCli; if (p.hidden) return;
      var mios = []; peds().forEach(function (x, i) { if (x.cliente === ses.n) mios.push({ x: x, i: i }); });
      $("#mis-pedidos").innerHTML = !mios.length ? "<p>Aún no tienes pedidos. Abre «Mi pedido» y arma el primero.</p>" : mios.reverse().map(function (o) {
        var x = o.x;
        return '<article class="pedido-card"><header><b>' + esc(x.num || "Pedido") + "</b><span>" + esc(x.fecha) + "</span><b>" + bs(x.total) + "</b></header>" + linea(x.estado || "Pendiente") +
          "<p>" + (x.items || []).map(function (i) { return i.c + " × " + esc(i.n); }).join(", ") + "</p>" +
          (x.tipo ? "<p><small>" + (x.tipo === "delivery" ? "Delivery a " + esc(x.dir) : "Recojo en tienda") + " · " + esc(x.entrega) + " " + esc(x.hora) + " · " + esc(x.pago) + "</small></p>" : "") +
          '<button type="button" class="btn btn-secundario" data-repetir="' + o.i + '">Repetir pedido</button></article>';
      }).join("");
    }
    function pintarAdmin() {
      var p = $("#panel-admin"); if (!p) return;
      p.hidden = !(ses && ses.rol === "admin"); if (p.hidden) return;
      var v = inv(), nb = v.filter(function (x) { return x.s < x.m; }).length;
      var filas = v.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) { return filtro !== "bajo" || o.x.s < o.x.m; });
      $("#adm-insumos").innerHTML =
        '<div class="tabla-barra"><label>Mostrar <select id="filtro-insumos"><option value="todos"' + (filtro === "todos" ? " selected" : "") +
        '>Todos los insumos</option><option value="bajo"' + (filtro === "bajo" ? " selected" : "") + '>Solo stock bajo</option></select></label>' +
        '<p class="tabla-resumen">' + v.length + " insumos · " + nb + " con stock bajo</p></div>" +
        '<div class="tabla-scroll" role="region" aria-labelledby="cap-insumos" tabindex="0"><table class="tabla-admin"><caption id="cap-insumos">Inventario de insumos</caption>' +
        '<thead><tr><th scope="col">Insumo</th><th scope="col">Stock actual</th><th scope="col">Mínimo</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead><tbody>' +
        (filas.length ? filas.map(function (o) {
          var x = o.x, i = o.i, bajo = x.s < x.m, n = esc(x.n);
          return '<tr class="' + (bajo ? "fila-baja" : "") + '"><th scope="row">' + n + '</th><td><label class="sr-only" for="st-' + i + '">Stock de ' + n + " en " + esc(x.u) +
            '</label><input id="st-' + i + '" class="inp-stock" type="number" min="0" value="' + x.s + '" data-s="' + i + '"> ' + esc(x.u) + "</td><td>" + x.m + " " + esc(x.u) + "</td><td>" +
            (bajo ? '<span class="etq-bajo">⚠ Stock bajo</span>' : '<span class="etq-ok">✓ Normal</span>') + '</td><td class="acc">' +
            '<button type="button" data-i="' + i + '" data-a="-1" aria-label="Restar 1 a ' + n + '">−</button> ' +
            '<button type="button" data-i="' + i + '" data-a="1" aria-label="Sumar 1 a ' + n + '">+</button> ' +
            '<button type="button" data-i="' + i + '" data-a="x" aria-label="Eliminar ' + n + '">×</button></td></tr>';
        }).join("") : '<tr><td colspan="5">No hay insumos para mostrar.</td></tr>') + "</tbody></table></div>";
      var ps = peds(), pend = ps.filter(function (x) { return x.estado !== "Entregado"; }).length, ventas = 0;
      ps.forEach(function (x) { if (x.estado === "Entregado") ventas += x.total; });
      $("#adm-resumen").innerHTML = [[v.length, "Insumos registrados"], [nb, "Con stock bajo"], [pend, "Pedidos pendientes"], ["Bs. " + ventas.toFixed(2), "Ventas entregadas"]].map(function (k) {
        return '<div class="kpi"><b>' + k[0] + "</b><span>" + k[1] + "</span></div>";
      }).join("");
      var falta = v.filter(function (x) { return x.s < x.m; });
      $("#adm-reponer").innerHTML = !falta.length ? "<p>Todo el stock está por encima del mínimo.</p>" : '<ul class="lista">' + falta.map(function (x) {
        return "<li><span>" + esc(x.n) + "</span><b>Pedir " + (x.m * 2 - x.s) + " " + esc(x.u) + "</b></li>";
      }).join("") + "</ul>";
      $("#adm-pedidos").innerHTML = !ps.length ? "<p>No hay pedidos todavía.</p>" : '<ul class="lista">' + ps.map(function (x, i) {
        return "<li><span><b>" + esc(x.num || "") + " · " + esc(x.cliente) + "</b> · " + esc(x.estado) + "<br>" + esc(x.fecha) + " · Bs. " + x.total.toFixed(2) + "<br>" + (x.items || []).map(function (i) { return i.c + " × " + esc(i.n); }).join(", ") + (x.tipo ? "<br><small>" + (x.tipo === "delivery" ? "Delivery: " + esc(x.dir) : "Recojo en tienda") + " · " + esc(x.entrega) + " " + esc(x.hora) + " · " + esc(x.pago) + " · Tel. " + esc(x.tel) + "</small>" : "") + (x.nota ? "<br><em>Nota: " + esc(x.nota) + "</em>" : "") + "</span>" +
          (x.estado !== "Entregado" ? '<button class="btn-pedir" style="width:auto" data-e="' + i + '">Pasar a «' + ESTADOS[ESTADOS.indexOf(x.estado) + 1] + "»</button>" : "<b>Entregado</b>") + "</li>";
      }).reverse().join("") + "</ul>";
    }
    function pintarAcceso() {
      var adm = !!(ses && ses.rol === "admin"), d = $("#despensa");
      if (d) d.hidden = !adm;
      document.querySelectorAll("[data-solo-admin]").forEach(function (x) { x.hidden = !adm; });
    }
    function pintar() { pintarAcceso(); pintarSesion(); pintarProductos(); pintarDespensa(); pintarCliente(); pintarAdmin(); }

    // Eventos
    document.addEventListener("click", function (e) {
      var t = e.target, b;
      if (t.closest(".btn-login, [data-login]")) return abrir();
      if (t.closest(".btn-salir")) { ses = null; carrito = {}; cupon = 0; nota = ""; try { localStorage.removeItem(K.ses); } catch (x) {} toast("Sesión cerrada"); return pintar(); }
      if ((b = t.closest(".btn-pedir[data-e]"))) { var ps = peds(); var o = ps[+b.dataset.e]; o.estado = ESTADOS[Math.min(3, ESTADOS.indexOf(o.estado) + 1)]; set(K.ped, ps); pintarAdmin(); return pintarCliente(); }
      if ((b = t.closest(".btn-pedir"))) {
        if (!ses) return abrir();
        if (ses.rol !== "cliente") return toast("Entra como cliente para hacer pedidos");
        var card = b.closest(".producto"), n = card.dataset.nombre;
        carrito[n] = carrito[n] || { c: 0, p: parseFloat(card.dataset.precio) }; carrito[n].c++;
        toast(n + " agregado al pedido"); fab.classList.remove("pulso"); void fab.offsetWidth; fab.classList.add("pulso"); return pintarCliente();
      }
      if ((b = t.closest("[data-paso]"))) { paso = +b.dataset.paso; return rCarrito(); }
      if ((b = t.closest("[data-ir]"))) { car.close(); var dd = $(b.dataset.ir); if (dd) dd.scrollIntoView({ behavior: "smooth" }); return; }
      if ((b = t.closest("[data-repetir]"))) {
        var ord = peds()[+b.dataset.repetir];
        (ord.items || []).forEach(function (i) {
          var c = Array.prototype.filter.call(document.querySelectorAll(".producto[data-nombre]"), function (x) { return x.dataset.nombre === i.n; })[0];
          if (c) { carrito[i.n] = carrito[i.n] || { c: 0, p: parseFloat(c.dataset.precio) }; carrito[i.n].c += i.c; }
        });
        toast("Productos agregados a tu pedido"); pintarCliente(); return abrirCarrito();
      }
      if (t.closest("[data-cupon]")) {
        var c = ($("#cupon").value || "").trim().toUpperCase();
        if (c === "DULCE10") { cupon = 0.1; toast("Cupón aplicado: 10% de descuento"); } else toast("Cupón no válido");
        return pintarCliente();
      }
      if ((b = t.closest("[data-q]"))) {
        var k = b.dataset.q; carrito[k].c += +b.dataset.d; if (carrito[k].c <= 0) delete carrito[k]; return pintarCliente();
      }
      if ((b = t.closest("[data-a]"))) {
        var v = inv(), i = +b.dataset.i, a = b.dataset.a, nom = v[i].n;
        if (a === "x") { v.splice(i, 1); anunciar(nom + " eliminado"); } else { v[i].s = Math.max(0, v[i].s + +a); anunciar(nom + ": " + v[i].s + " " + v[i].u); }
        set(K.inv, v); pintarAdmin(); pintarDespensa();
        var sig = $('[data-i="' + i + '"][data-a="' + a + '"]') || $(".tabla-scroll"); if (sig) sig.focus(); return;
      }
      if (t.closest("#reset-demo")) { try { localStorage.removeItem(K.inv); localStorage.removeItem(K.ped); } catch (x) {} toast("Datos restablecidos"); pintar(); }
    });
    var fi = $("#form-insumo");
    if (fi) fi.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = inv(); v.push({ n: fi.n.value.trim(), u: fi.u.value.trim(), s: +fi.s.value, m: +fi.m.value });
      set(K.inv, v); fi.reset(); toast("Insumo agregado"); pintarAdmin(); pintarDespensa();
    });
    document.addEventListener("change", function (e) {
      var t = e.target;
      if (t.id === "filtro-insumos") { filtro = t.value; pintarAdmin(); var f = $("#filtro-insumos"); if (f) f.focus(); return; }
      if (t.dataset && t.dataset.s !== undefined) {
        var v = inv(), i = +t.dataset.s; v[i].s = Math.max(0, parseInt(t.value, 10) || 0);
        set(K.inv, v); anunciar(v[i].n + ": " + v[i].s + " " + v[i].u); pintarAdmin(); pintarDespensa();
        var s = $("#st-" + i); if (s) s.focus();
      }
    });
    document.addEventListener("input", function (e) {
      var f = e.target.form; if (!f || f.id !== "form-entrega") return;
      var n = e.target.name;
      if (n === "nota") nota = e.target.value;
      else if (n === "tipo") { datos.tipo = e.target.value; rCarrito(); var r = $('#form-entrega [name="tipo"]:checked'); if (r) r.focus(); }
      else datos[n] = e.target.value;
    });
    document.addEventListener("submit", function (e) {
      if (e.target.id !== "form-entrega") return;
      e.preventDefault();
      var T = totales(), l = peds(), items = Object.keys(carrito).map(function (k) { return { n: k, c: carrito[k].c }; });
      var ped = { num: "PE-" + (1001 + l.length), cliente: ses.n, items: items, sub: T.s, envio: T.e, total: T.t, fecha: new Date().toLocaleString("es-BO"), estado: "Pendiente",
        tipo: datos.tipo, entrega: datos.fecha.split("-").reverse().join("/"), hora: datos.hora, dir: datos.tipo === "delivery" ? datos.dir : "", tel: datos.tel, pago: datos.pago, nota: nota };
      l.push(ped); set(K.ped, l);
      ultimo = { num: ped.num, tipo: ped.tipo, dir: ped.dir, ent: ped.entrega, hora: ped.hora };
      carrito = {}; cupon = 0; nota = ""; datos.fecha = ""; datos.hora = ""; paso = 3;
      pintarCliente(); pintarAdmin(); toast("¡Pedido confirmado!");
    });
    document.querySelectorAll(".filtro").forEach(function (f) {
      f.addEventListener("click", function () {
        var cat = f.dataset.filtro, n = 0;
        document.querySelectorAll(".filtro").forEach(function (o) { o.setAttribute("aria-pressed", o === f ? "true" : "false"); });
        document.querySelectorAll(".producto[data-cat]").forEach(function (p) {
          p.hidden = !(cat === "todos" || p.dataset.cat === cat); if (!p.hidden) n++;
        });
        $("#cat-resumen").textContent = "Mostrando " + n + " productos";
      });
    });
    pintar();
  });
})();

/* ===== Fondo: el degradado se desplaza suavemente al hacer scroll ===== */
(function () {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var espera = false;
  function mover() {
    espera = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var r = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    var s = document.documentElement.style;
    s.setProperty("--dx", (r * 24).toFixed(1) + "%");
    s.setProperty("--dy", (r * 30).toFixed(1) + "%");
  }
  window.addEventListener("scroll", function () {
    if (!espera) { espera = true; requestAnimationFrame(mover); }
  }, { passive: true });
  document.addEventListener("DOMContentLoaded", mover);
})();
/*nuevo*/

/* ===== Aviso discreto al pasar el cursor (o el foco) por el menú principal ===== */
(function () {
  "use strict";

  // Edita aquí los textos del aviso de cada página.
  var AVISOS = {
    "index.html": "Conoce Pastelería Esmeralda: productos estrella, catálogo completo, cómo funciona el sistema y cómo visitarnos.",
    "Marco_teorico.html": "Antecedentes, planteamiento del problema, objetivos, método y planificación del proyecto.",
    "Análisis_estructurado.html": "Teoría general: el sistema se descompone en procesos pequeños y se sigue cómo circulan los datos, del modelo ambiental a los diagramas por niveles.",
    "Análisis_orientado_a_objetos.html": "Teoría general: el sistema se modela como objetos que reúnen datos y comportamiento, y se muestra cómo se relacionan en un diagrama general.",
    "Videos.html": "Videos del proyecto: un recorrido en video por el análisis estructurado y otro por el análisis orientado a objetos."
  };

  document.addEventListener("DOMContentLoaded", function () {
    var nav = document.querySelector(".sidebar-nav");
    if (!nav) return;

    var mapa = {};
    Object.keys(AVISOS).forEach(function (k) { mapa[k.normalize("NFC")] = AVISOS[k]; });

    var css = document.createElement("style");
    css.textContent =
      ".aviso-menu{position:fixed;left:22px;bottom:22px;z-index:250;max-width:min(340px,calc(100vw - 44px));padding:12px 18px 14px;color:#fdf3d3;background:var(--cafe-2,#21130a);border:2px solid var(--miel,#e9b949);border-left-width:6px;border-radius:16px;box-shadow:0 10px 26px rgba(0,0,0,.35);pointer-events:none;opacity:0;transform:translateY(8px);transition:opacity .18s ease,transform .18s ease}" +
      ".aviso-menu.visible{opacity:1;transform:translateY(0)}" +
      ".aviso-menu strong{display:block;margin-bottom:4px;font:700 1.05rem var(--f-titulo,Georgia,serif);color:var(--oro-suave,#e6c575)}" +
      ".aviso-menu span{display:block;font:500 .9rem/1.5 var(--f-texto,Arial,sans-serif)}" +
      "@media (prefers-reduced-motion:reduce){.aviso-menu{transition:none;transform:none}}";
    document.head.appendChild(css);

    var aviso = document.createElement("div");
    aviso.className = "aviso-menu";
    aviso.setAttribute("role", "status");
    aviso.setAttribute("aria-live", "polite");
    aviso.setAttribute("aria-hidden", "true");
    aviso.innerHTML = "<strong></strong><span></span>";
    document.body.appendChild(aviso);
    var titulo = aviso.querySelector("strong"), texto = aviso.querySelector("span");

    var tMostrar = null;
    function mostrar(enlace) {
      var href = (enlace.getAttribute("href") || "").split("#")[0].normalize("NFC");
      var msg = mapa[href];
      if (!msg) return;
      clearTimeout(tMostrar);
      tMostrar = setTimeout(function () {
        titulo.textContent = enlace.textContent.trim();
        texto.textContent = msg;
        aviso.setAttribute("aria-hidden", "false");
        aviso.classList.add("visible");
      }, 180);
    }
    function ocultar() {
      clearTimeout(tMostrar);
      aviso.classList.remove("visible");
      aviso.setAttribute("aria-hidden", "true");
    }

    // El aviso sigue visible mientras recorres el submenú y se va al salir del elemento.
    nav.querySelectorAll(":scope > ul > li").forEach(function (li) {
      var enlace = li.querySelector(":scope > a");
      if (!enlace) return;
      li.addEventListener("mouseenter", function () { mostrar(enlace); });
      li.addEventListener("mouseleave", ocultar);
      li.addEventListener("focusin", function () { mostrar(enlace); });
      li.addEventListener("focusout", function (e) { if (!li.contains(e.relatedTarget)) ocultar(); });
      enlace.addEventListener("click", ocultar);
    });
  });
})();

/* ===== Botón «Ver productos» (index): música en bucle, se detiene al volver a pulsarlo ===== */
(function () {
  "use strict";

  var RUTA_CANCION = "ver_sound.mpeg"; // ← pon aquí la ruta de tu canción
  var VOLUMEN = 0.6;                        // de 0 a 1

  document.addEventListener("DOMContentLoaded", function () {
    var boton = document.querySelector('.header-actions a[href="#productos"]');
    if (!boton) return; // en las demás páginas no hace nada

    var audio = new Audio(RUTA_CANCION);
    audio.loop = true;
    audio.volume = VOLUMEN;
    audio.preload = "none";

    var textoBase = boton.textContent.trim();
    boton.setAttribute("aria-pressed", "false");

    function marcar(sonando) {
      boton.setAttribute("aria-pressed", sonando ? "true" : "false");
      boton.textContent = sonando ? textoBase + " ♪" : textoBase;
      boton.title = sonando ? "Pulsa de nuevo para detener la música" : "";
    }

    // El enlace sigue llevando a #productos; aquí solo se alterna la música.
    boton.addEventListener("click", function () {
      if (audio.paused) {
        audio.play().then(function () { marcar(true); }).catch(function () {
          marcar(false);
          console.warn("No se pudo reproducir la canción. Revisa la ruta: " + RUTA_CANCION);
        });
      } else {
        audio.pause();
        audio.currentTime = 0;
        marcar(false);
      }
    });

    window.addEventListener("pagehide", function () { audio.pause(); });
  });
})();
