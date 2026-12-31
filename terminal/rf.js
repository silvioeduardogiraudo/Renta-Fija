/* ============================================================================
   RENTA FIJA · por Silvio Giraudo, Agente Productor CNV
   Sección de la Terminal Absoluta (22/12/2026, pedido de Gonza).

   Este archivo es de Silvio: lo mantiene él desde su repo (silvioeduardogiraudo/renta-fija, carpeta terminal/).
   Un robot de la Terminal lo copia, lo revisa y lo publica solo. Guía completa: terminal/GUIA.md en ese repo.

   Cómo está armado:
     1. DATOS       → bonos, ONs, letras, CER, TAMAR, calificaciones. Es lo que más se toca.
     2. CÁLCULOS    → TIR, duración, paridad, flujos (los mismos de la web de Silvio).
     3. PANTALLA    → tablas, curva, ficha y el plan Pro.
   Reglas para que el robot lo acepte: todo queda dentro de este archivo, sin cargar otros scripts, sin eval,
   y solo se toca lo que está dentro de la sección (#top-rf). Los ids se escriben como en la web de Silvio
   (#liq, #tbl…): la función $ les agrega «rf-» sola para que no choquen con el resto de la Terminal.
   Precios: los publica el robot de Silvio en prices.json (IOL), cada 15 minutos durante la rueda.
   ============================================================================ */
(() => {
"use strict";
const T = window.TA || {};
const SITE = "https://silvioeduardogiraudo.github.io/Renta-Fija/";
// cómo suscribirse a la Pro (lo completa Silvio): texto del botón y link (WhatsApp, mail o formulario)
const CONTACTO = {txt: "Escribile a Silvio por WhatsApp", url: "https://wa.me/5491157354491?text=" + encodeURIComponent("Hola Silvio, quiero suscribirme a la Pro de Renta Fija de la Terminal Absoluta.")};
// precio de la Pro de Renta Fija (lo define Silvio, 23/12/2026): se muestra en el plan Pro, en la prueba y al vencer
const PRECIO = {mes: "$10.000", anio: "$100.000", nota: "2 meses de regalo", pago: "por transferencia", alias: "silviogi.inv"};
let R = null, LISTO = false, TAB = "usd";
const $ = s => R.querySelector(s.replace(/#([\w-]+)/g, "#rf-$1"));

const CSS = `
#top-rf{--rf-ny:var(--vale);--rf-ar:var(--cara)}
#top-rf .rf{max-width:1560px;margin:0 auto;padding:22px 22px 60px}
#top-rf h1{font-family:var(--serif);font-weight:600;font-size:30px;line-height:1.1;margin:2px 0 6px}
#top-rf h2{font-family:var(--serif);font-weight:600;font-size:19px;margin:0 0 4px}
#top-rf h3{font-family:var(--serif);font-weight:600;font-size:17px;margin:0 0 6px}
#top-rf h4.rf-sub{margin:18px 0 4px;font-size:14px;font-weight:600}
#top-rf p{margin:0 0 10px;max-width:78ch}
#top-rf .mute{color:var(--tx3)}#top-rf .small{font-size:12.5px}
#top-rf .warn{color:var(--warn)}
#top-rf .rf-ey{display:inline-flex;align-items:center;gap:8px;font-size:12px;color:var(--tx2);background:var(--pn);border:1px solid var(--ln);border-radius:14px;padding:3px 10px 3px 8px}
#top-rf .rf-ey i{width:7px;height:7px;border-radius:50%;background:var(--vale)}
#top-rf .rf-ey b{color:var(--tx1);font-weight:600}
#top-rf .rf-h{display:flex;flex-wrap:wrap;gap:14px 32px;align-items:flex-end;justify-content:space-between;margin-bottom:14px}
#top-rf .ctl,#top-rf .row2{display:flex;flex-wrap:wrap;gap:10px 12px;align-items:flex-end}
#top-rf .row2{margin:10px 0}
#top-rf label{display:flex;flex-direction:column;font-size:12px;color:var(--tx3);gap:4px}
#top-rf input,#top-rf select,#top-rf textarea{font:inherit;font-size:14px;color:var(--tx1);background:var(--pn);border:1px solid var(--ln);border-radius:8px;padding:7px 10px;min-height:36px}
#top-rf input[type=number],#top-rf input[inputmode=decimal]{font-family:var(--mono)}
#top-rf input:focus,#top-rf select:focus,#top-rf textarea:focus{outline:2px solid var(--ui);outline-offset:1px}
#top-rf input[type=range]{padding:0;background:none;border:none;accent-color:var(--ui)}
#top-rf input[type=checkbox]{min-height:0;accent-color:var(--ui)}
#top-rf .rf-b{font:inherit;font-size:13px;font-weight:500;background:var(--ui);color:#fff;border:1px solid var(--ui);border-radius:18px;padding:7px 16px;min-height:36px;cursor:pointer}
#top-rf .rf-b:hover{background:var(--ui2)}
#top-rf .rf-b.ghost{background:var(--pn);color:var(--tx1);border-color:var(--ln2)}
#top-rf .rf-b.ghost:hover{border-color:var(--tx3)}
#top-rf .rf-b.chico{font-size:12px;padding:4px 10px;min-height:28px}
#top-rf td .rf-b{font-family:var(--sans)}
#top-rf .rf-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px;border-bottom:1px solid var(--ln);padding-bottom:12px}
#top-rf .rf-tabs button{font:inherit;font-size:13px;background:var(--pn);border:1px solid var(--ln);color:var(--tx2);border-radius:18px;padding:6px 14px;cursor:pointer;display:inline-flex;align-items:center;gap:7px}
#top-rf .rf-tabs button:hover{color:var(--tx1);border-color:var(--ln2)}
#top-rf .rf-tabs button.on{background:var(--ui);border-color:var(--ui);color:#fff}
#top-rf .rf-tabs .c{display:none}
#top-rf .rf-tabs .pro-t{margin-left:auto;border-color:var(--anal);color:var(--anal)}
#top-rf .rf-tabs .pro-t.on{background:var(--anal);border-color:var(--anal);color:#fff}
#top-rf .rf-chips{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 14px}
#top-rf .rf-chips button{font:inherit;font-size:12.5px;background:var(--pn);border:1px solid var(--ln);color:var(--tx2);border-radius:16px;padding:4px 12px;cursor:pointer}
#top-rf .rf-chips button.on{border-color:var(--anal);color:var(--tx1);background:var(--anal-a)}
#top-rf .rf-cuerpo{display:grid;grid-template-columns:minmax(0,1fr);gap:18px}
@media (min-width:1280px){#top-rf .rf-cuerpo.con-ficha{grid-template-columns:minmax(0,1fr) 470px}#top-rf .rf-ficha{position:sticky;top:12px;align-self:start;max-height:calc(100vh - 90px);overflow:auto}}
#top-rf .card,#top-rf .pro{background:var(--pn);border:1px solid var(--ln);border-radius:14px;padding:16px 18px}
#top-rf .pro+.pro{margin-top:16px}
#top-rf .fig{position:relative;min-height:400px;background:var(--bg2);border:1px solid var(--ln);border-radius:14px;margin:4px 0 18px}
#top-rf .fig>svg{position:absolute;inset:0;width:100%;height:100%}
#top-rf .fig text{font-family:var(--mono)}
#top-rf .scroll{overflow-x:auto}
#top-rf table{border-collapse:collapse;width:100%;font-size:13px;font-variant-numeric:tabular-nums}
#top-rf th,#top-rf td{padding:7px 9px;border-bottom:1px solid var(--ln);text-align:right;white-space:nowrap}
#top-rf td{font-family:var(--mono);font-size:12.5px}
#top-rf th{font-size:11.5px;color:var(--tx3);font-weight:500;font-family:var(--sans)}
#top-rf th:first-child,#top-rf td:first-child{text-align:left}
#top-rf tbody tr[data-t],#top-rf tbody tr[data-pt],#top-rf tbody tr[data-on],#top-rf tbody tr[data-ct]{cursor:pointer}
#top-rf tbody tr:hover,#top-rf tr.sel{background:var(--pn2)}
#top-rf tr.sel td:first-child{box-shadow:inset 3px 0 0 var(--ui)}
#top-rf td input{width:92px;min-height:30px;padding:4px 7px;text-align:right;font-size:12.5px;background:var(--bg2)}
#top-rf td.small{font-family:var(--sans)}
#top-rf .tk{font-family:var(--mono);font-weight:600;color:var(--tx1)}
#top-rf .tag{display:inline-block;font-family:var(--sans);font-size:11px;font-weight:500;padding:1px 7px;border-radius:99px;background:var(--pn3);color:var(--tx2);margin-left:2px}
#top-rf .rf-sec{margin-bottom:26px}
#top-rf .rf-sec>p.small{margin-bottom:8px}
#top-rf .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(128px,1fr));gap:8px;margin:12px 0 14px}
@media (min-width:1600px){#top-rf .rf-cuerpo.con-ficha{grid-template-columns:minmax(0,1fr) 540px}}
#top-rf .rf-ficha th,#top-rf .rf-ficha td{padding:6px 6px}
#top-rf .kpi{background:var(--bg2);border:1px solid var(--ln);border-radius:10px;padding:8px 11px}
#top-rf .kpi b{display:block;font-family:var(--mono);font-size:16px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#top-rf .kpi span{font-size:11.5px;color:var(--tx3)}
#top-rf .rf-ficha h2{font-size:17px;line-height:1.3}
#top-rf .msg{min-height:20px;font-size:13px;color:var(--warn)}
#top-rf .comp{display:flex;height:30px;border-radius:8px;overflow:hidden;margin:10px 0 6px}
#top-rf .comp span{display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;color:#0a2540;white-space:nowrap;overflow:hidden}
#top-rf #rf-calKpi .card{padding:10px 14px;min-width:150px}#top-rf #rf-calKpi .card b{font-family:var(--mono);font-size:16px}
#top-rf .rf-precio{margin:10px 0 12px;padding:9px 12px;border-left:3px solid var(--ac,#4a8dff);border-radius:6px;background:rgba(74,141,255,.10);font-size:13.5px;line-height:1.5}
#top-rf .calif{font-weight:600;white-space:nowrap}
#top-rf .pill{display:inline-block;padding:2px 10px;border-radius:99px;font-size:12px;font-weight:600}.pill.g{background:#d7f3e4;color:#16774a}.pill.a{background:#fbecd2;color:#9a5d00}.pill.r{background:#ffe0e8;color:#b3204d}
#top-rf textarea{width:100%;min-height:110px;font-family:var(--mono);font-size:12.5px}
#top-rf details{margin-top:12px}#top-rf summary{cursor:pointer;color:var(--link);min-height:36px;display:flex;align-items:center;font-size:13.5px}
#top-rf code{font-family:var(--mono);background:var(--pn2);padding:1px 5px;border-radius:4px}
#top-rf .rf-pie{margin-top:28px;padding-top:16px;border-top:1px solid var(--ln);display:grid;gap:4px}
#top-rf .rf-firma{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:12.5px;color:var(--tx3);margin-top:16px}
#top-rf .rf-firma b{color:var(--tx2)}
#top-rf .rf-pv{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:22px;align-items:start}
#top-rf .rf-pv ul{margin:10px 0 0;padding:0;list-style:none;display:grid;gap:7px}
#top-rf .rf-pv li{display:flex;gap:9px;font-size:13.5px;color:var(--tx2)}#top-rf .rf-pv li i{color:var(--anal);font-style:normal}
#top-rf .rf-pv .rf-acc{background:var(--bg2);border:1px solid var(--ln2);border-radius:12px;padding:16px}
#top-rf .rf-pv .rf-acc .rf-b{width:100%;margin-top:8px;font-size:14px}
#top-rf .rf-av{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:6px 0 10px}
#top-rf .rf-nota{background:var(--anal-a);border-left:3px solid var(--anal);padding:8px 10px;border-radius:6px;font-size:12.5px;color:var(--tx2)}
@media (max-width:900px){#top-rf .rf-pv{grid-template-columns:minmax(0,1fr)}}
@media (max-width:700px){
  #top-rf .rf{padding:14px 12px 50px}#top-rf h1{font-size:25px}
  #top-rf input,#top-rf select,#top-rf textarea{font-size:16px}
  #top-rf .fig{min-height:330px}
  #top-rf .rf-tabs{flex-wrap:nowrap;gap:5px}#top-rf .rf-tabs .l{display:none}#top-rf .rf-tabs .c{display:inline}
  #top-rf .rf-tabs button{flex:1 1 auto;justify-content:center;padding:6px 8px}#top-rf .rf-tabs .pro-t{margin-left:0}
  #top-rf .card,#top-rf .pro{padding:14px 12px}
}`;

const HTML = `<div class="rf">
 <div class="rf-h">
  <div>
   <span class="rf-ey"><i></i><span>Renta Fija · por <b>Silvio Giraudo</b>, Agente Productor CNV</span></span>
   <h1>Renta fija Argentina</h1>
   <p class="mute">Curva soberana en dólares, fichas con flujo de fondos y calculadora de letras en pesos. Hacé clic en un bono para ver su ficha.</p>
  </div>
  <div class="ctl"><label>Fecha de liquidación<input type="date" id="liq"></label></div>
 </div>
 <nav class="rf-tabs" id="tabs" aria-label="Partes de Renta Fija">
  <button type="button" data-rft="usd" class="on"><span class="l">Bonos en dólares</span><span class="c">Dólares</span></button>
  <button type="button" data-rft="ons"><span class="l">Obligaciones negociables</span><span class="c">ONs</span></button>
  <button type="button" data-rft="pesos"><span class="l">Pesos: tasa fija, CER y TAMAR</span><span class="c">Pesos</span></button>
  <button type="button" data-rft="pro" class="pro-t">★ <span class="l">Plan Pro</span><span class="c">Pro</span></button>
 </nav>
 <p class="small warn" id="srcNote"></p>
 <div class="rf-cuerpo con-ficha" id="cuerpo">
  <div class="rf-main">
   <div data-pane="usd">
    <div class="rf-sec">
     <div class="rf-h" style="margin-bottom:4px"><div><h2>Curva soberana: TIR contra duración</h2><p class="small mute">Tocá un punto para ver la ficha del bono.</p></div>
      <div class="ctl"><label>Ley<select id="ley"><option value="all">Ambas</option><option value="NY">Globales (NY)</option><option value="AR">Bonares (AR)</option></select></label></div></div>
     <div class="fig" id="fig"><svg id="curve" role="img" aria-label="Curva TIR versus duración modificada"></svg></div>
    </div>
    <div class="rf-sec">
     <h2>Soberanos hard dollar</h2>
     <p class="small mute">Precio por cada 100 VN originales (precio sucio, como cotiza en BYMA). TIR efectiva anual.</p>
     <div class="scroll"><table id="tbl"><thead><tr><th>Ticker</th><th>Precio USD</th><th>Precio $</th><th>TIR</th><th>Dur. mod.</th><th>Paridad</th><th>Valor técnico</th><th>Cupón corrido</th><th>Residual</th><th>Cupón actual</th><th>Próximo pago</th><th>Vencimiento</th></tr></thead><tbody></tbody></table></div>
    </div>
   </div>
   <div data-pane="ons" hidden>
    <div class="rf-sec">
     <h2>Obligaciones negociables en dólares</h2>
     <p class="small mute">Precio por cada 100 VN en dólar MEP (versión D) y en pesos. El dólar implícito es precio en pesos ÷ precio en dólares: si da muy distinto al MEP, esa ON opera poco en pesos. Hacé clic en una ON para ver su flujo de fondos.</p>
     <div class="ctl" style="margin-bottom:10px"><label>Empresa<select id="onEmp"><option value="">Todas</option></select></label></div>
     <div class="scroll"><table id="ons"><thead><tr><th>Ticker</th><th>Empresa</th><th>Calificación</th><th>Precio USD</th><th>Precio $</th><th>Dólar implícito</th><th>TIR</th><th>Dur. mod.</th><th>Paridad</th><th>Cupón</th><th>Lámina mín.</th><th>Ley</th><th>Próximo pago</th><th>Vencimiento</th></tr></thead><tbody></tbody></table></div>
     <p class="small mute" style="margin-top:10px">Calificación del emisor en escala nacional de FIX SCR (afiliada de Fitch). AAA(arg) es la nota más alta del país y compara empresas argentinas entre sí: no significa que no tengan riesgo.</p>
    </div>
   </div>
   <div data-pane="pesos" hidden>
    <div class="rf-sec">
     <h2>Letras y bonos en pesos</h2>
     <p class="small mute">Hacé clic en una letra para ver su flujo y cuánto cobrás. LECAP y BONCAP: cargá el pago final cada 100 VN (está en el prospecto o en la ficha de IOL) y el precio. Calcula TNA, TEM y TIREA.</p>
     <div class="scroll"><table id="pesos"><thead><tr><th>Ticker</th><th>Vence</th><th>Pago final</th><th>Precio $</th><th>Días</th><th>TNA</th><th>TEM</th><th>TIREA</th></tr></thead><tbody></tbody></table></div>
    </div>
    <div class="rf-sec">
     <h2>Bonos CER y LECER (ajustan por inflación)</h2>
     <p class="small mute">TIR real: lo que rinden por encima de la inflación. Hacé clic en uno para ver cuánto cobrarías según la inflación que esperes. <span id="cerNote"></span></p>
     <div class="scroll"><table id="cer"><thead><tr><th>Ticker</th><th>Vence</th><th>Precio $</th><th>Valor técnico</th><th>Paridad</th><th>TIR real</th><th>Dur. mod.</th><th>Días</th></tr></thead><tbody></tbody></table></div>
    </div>
    <div class="rf-sec">
     <h2>Bonos TAMAR y duales CER/TAMAR</h2>
     <p class="small mute">Pagan todo al vencimiento. Los TAMAR capitalizan la tasa que pagan los bancos por depósitos grandes (más un margen); los duales pagan lo que resulte mayor entre CER y TAMAR + margen. La TIR es una <b>estimación suponiendo que la TAMAR se mantiene en el nivel actual</b>: si las tasas suben, rinden más; si bajan, menos (en los duales, el CER pone un piso).</p>
     <div class="scroll"><table id="tamar"><thead><tr><th>Ticker</th><th>Tipo</th><th>Vence</th><th>Precio $</th><th>Valor técnico (est.)</th><th>Paridad</th><th>TIR est.</th><th>TEM est.</th><th>Días</th></tr></thead><tbody></tbody></table></div>
     <p class="small mute" style="margin-top:8px">Valor técnico y pago final estimados a partir de datos de mercado del 18/12/2026; se recalibran periódicamente.</p>
    </div>
    <div class="rf-sec"><h2>Próximos a sumar</h2><div id="pend"></div></div>
   </div>
   <div data-pane="pro" hidden>
    <div id="proSin" class="pro" hidden><h3>Plan Pro de Renta Fija</h3><p>La Pro de Renta Fija se usa desde <b>terminalabsoluta.com</b>, con tu cuenta de la Terminal.</p></div>
    <div id="proNo" hidden>
     <div class="pro rf-pv">
      <div>
       <h3>Plan Pro de Renta Fija</h3>
       <p>Carteras recomendadas por perfil, liquidez por plazo, arbitrajes y análisis de cada empresa, armados por un asesor matriculado en CNV.</p>
       <ul>
        <li><i>▲</i><span><b>Carteras recomendadas</b> por perfil, armadas y actualizadas por Silvio</span></li>
        <li><i>▲</i><span><b>Ficha de cada empresa:</b> ¿va a poder pagar? Semáforo, calificación y último balance</span></li>
        <li><i>▲</i><span><b>Mi cartera:</b> cuánto vale, cuánto gané y cuánto cobro por mes</span></li>
        <li><i>▲</i><span><b>Alertas</b> de precio o de TIR, al celular y por mail</span></li>
        <li><i>▲</i><span><b>¿Tasa fija, CER o dólar?</b> Lo que espera el mercado</span></li>
        <li><i>▲</i><span><b>Arbitrajes:</b> ley argentina o Nueva York, dólar MEP y ONs de la misma empresa</span></li>
        <li><i>▲</i><span><b>Simulador:</b> ¿qué pasa con tus bonos si el riesgo país sube o baja?</span></li>
        <li><i>▲</i><span><b>Liquidez por plazo:</b> dónde poner la plata para tenerla a tiempo</span></li>
        <li><i>▲</i><span><b>¿Plazo fijo, caución, fondo o Lecap?</b> Dónde rinden más tus pesos</span></li>
        <li><i>▲</i><span><b>Próximos pagos</b> de todos los bonos y ONs, y lo que cobrás vos</span></li>
        <li><i>▲</i><span><b>Calculadora precio ↔ TIR</b> y sensibilidad de cada bono y ON</span></li>
        <li><i>▲</i><span><b>Fondos comunes:</b> los que más rinden, money market, renta fija y más</span></li>
        <li><i>▲</i><span><b>Descargas a Excel</b> de todas las tablas</span></li>
       </ul>
      </div>
      <div class="rf-acc" id="proAcc"></div>
     </div>
    </div>
    <div id="proOk" hidden>
     <p class="small mute" id="proWho"></p>
     <p class="rf-precio" id="proPrecio" hidden></p>
     <nav class="rf-chips" id="proChips" aria-label="Partes del plan Pro">
      <button type="button" data-pc="car" class="on">Carteras recomendadas</button><button type="button" data-pc="emp">Empresas</button><button type="button" data-pc="cal">Mi cartera</button><button type="button" data-pc="al">Mis alertas</button><button type="button" data-pc="ex">¿Tasa fija, CER o dólar?</button><button type="button" data-pc="arb">Arbitrajes</button><button type="button" data-pc="rp">Riesgo país</button><button type="button" data-pc="lq">Liquidez</button><button type="button" data-pc="pf">Plazo fijo vs Lecap</button><button type="button" data-pc="pag">Próximos pagos</button><button type="button" data-pc="calc">Calculadora</button><button type="button" data-pc="fci">Fondos comunes</button><button type="button" data-pc="xls">Descargar a Excel</button><button type="button" data-pc="adm" hidden>Administrar</button>
     </nav>
     <div class="pro" data-pb="adm" id="adminBox" hidden>
      <h3>Administrar suscriptores</h3>
      <p class="small mute">Solo lo ven los administradores de Renta Fija. Cada persona puede activar sola 7 días de prueba gratis desde el plan Pro; acá le das el alta cuando paga. Es aparte de la Terminal Pro: usa la misma cuenta.</p>
      <div class="row2"><label>Dar de alta un mail<input type="email" id="admMail" placeholder="mail con el que entra a la Terminal" style="min-width:260px"></label><button type="button" class="rf-b" data-alta="mes">+1 mes</button><button type="button" class="rf-b" data-alta="anio">+1 año</button></div>
      <div class="ctl" style="margin:12px 0 10px"><label>Buscar<input type="text" id="admQ" placeholder="mail"></label><label>Mostrar<select id="admF"><option value="todos">Todos</option><option value="prueba">En prueba</option><option value="pagos">Pagos activos</option><option value="vencidos">Vencidos / inactivos</option></select></label></div>
      <p class="small" id="admCnt" style="margin:0 0 8px"></p>
      <div class="scroll"><table id="admTbl"><thead><tr><th>Mail</th><th>Plan</th><th>Estado</th><th>Vence</th><th>Días</th><th>Acciones</th></tr></thead><tbody></tbody></table></div>
      <div class="msg" id="admMsg"></div>
      <h4 class="rf-sub">Contenido Pro: carteras recomendadas</h4>
      <p class="small mute">Formato: <code>{"actualizado":"2026-12-22","perfiles":[{"perfil":"Conservador","horizonte":"6 meses","items":[{"t":"S16F7","pct":40},{"t":"GD30","pct":60}]}]}</code>. Los porcentajes de cada perfil suman 100.</p>
      <textarea id="edCar" spellcheck="false"></textarea>
      <div class="row2"><button type="button" class="rf-b" data-ed="carteras">Guardar carteras</button><span class="small" id="edCarMsg"></span></div>
      <h4 class="rf-sub">Contenido Pro: fichas de empresas</h4>
      <p class="small mute">Formato: <code>{"actualizado":"2026-12-22","empresas":[{"nombre":"YPF","clave":"YPF","semaforo":"verde","calif":"AAA(arg)","calif_int":"","resumen":"…","periodo":"3T26","metricas":[["Deuda neta / EBITDA","1,9x"]],"vigilar":"…","proximo":"marzo 2027","fuente":"…"}]}</code>. «clave» es la empresa como figura en la tabla de ONs; «semaforo»: verde, amarillo o rojo.</p>
      <textarea id="edEmp" spellcheck="false"></textarea>
      <div class="row2"><button type="button" class="rf-b" data-ed="empresas">Guardar fichas</button><span class="small" id="edEmpMsg"></span></div>
     </div>
     <div class="pro" data-pb="car">
      <h3>Carteras recomendadas</h3>
      <p class="small mute" id="carAct"></p>
      <div class="row2"><label>Perfil<select id="carPerfil"></select></label><label>Si invertís ($)<input type="number" id="carMonto" value="1000000" step="100000" min="0"></label></div>
      <div class="comp" id="carComp"></div>
      <div class="scroll"><table id="carTbl"><thead><tr><th>Activo</th><th>Tipo</th><th>%</th><th>Monto $</th><th>Precio</th><th>Rendimiento</th><th>Próximo pago</th><th>Vence</th></tr></thead><tbody></tbody></table></div>
      <p class="small mute" style="margin-top:8px">Rendimientos en su propia unidad: TIR en dólares para bonos y ONs, TIREA en pesos para tasa fija y TIR real (por encima de la inflación) para CER.</p>
      <p class="rf-nota">Las carteras las arma y actualiza <b>Silvio Giraudo</b>, Agente Productor CNV. La Terminal Absoluta las muestra tal como él las publica.</p>
     </div>
     <div class="pro" data-pb="emp" hidden>
      <h3>Ficha de cada empresa: ¿va a poder pagar?</h3>
      <p class="small mute" id="empAct"></p>
      <div class="row2"><label>Empresa<select id="empSel"></select></label></div>
      <div id="empBox"></div>
     </div>
     <div class="pro" data-pb="cal" hidden>
      <h3>Mi cartera: cuánto vale, cuánto gané y cuánto cobro por mes</h3>
      <p class="small mute">Cargá los bonos, ONs y letras que tenés (o que pensás comprar) con sus nominales y, si querés, el precio al que compraste. Queda guardada en tu cuenta: la ves desde cualquier celular o computadora. <span id="calSync"></span></p>
      <div class="row2">
       <label>Papel<select id="calT"></select></label>
       <label>Nominales<input type="number" id="calN" value="1000" step="100" min="1"></label>
       <label>Precio de compra c/100 VN (opcional)<input type="number" id="calPC" step="0.01" min="0" placeholder="ej. 98,50"></label>
       <button type="button" class="rf-b" id="calAdd">Agregar</button>
      </div>
      <div class="scroll"><table id="calList"><thead><tr><th>Papel</th><th>Nominales</th><th>Precio compra</th><th>Precio hoy</th><th>Valor hoy</th><th>Resultado</th><th>Rinde hoy</th><th></th></tr></thead><tbody></tbody></table></div>
      <div id="calKpi" class="row2" style="margin:12px 0"></div>
      <div class="scroll"><table id="calMes"><thead><tr><th>Mes</th><th>En dólares</th><th>En pesos</th><th>De dónde viene</th></tr></thead><tbody></tbody></table></div>
      <p class="small mute" style="margin-top:8px">Dólares: renta y amortización de bonos y ONs. Pesos: pago final de Lecaps y Boncaps, y de bonos CER estimado con la inflación mensual que pongas en "¿Tasa fija, CER o dólar?". Los TAMAR y duales, con el pago final estimado con la TAMAR actual. Todavía no incluye TX28 ni dólar linked.</p>
     </div>
     <div class="pro" data-pb="al" hidden>
      <h3>Mis alertas</h3>
      <p class="small mute">Elegí un papel y una condición: cuando se cumpla, te llega un aviso al celular y un mail a la dirección de tu cuenta. Se revisa con cada actualización de precios (cada 15 minutos, de 11 a 18, días hábiles). Cada alerta avisa una vez; después la podés reactivar.</p>
      <div class="rf-av" id="alAv"></div>
      <div class="row2">
       <label>Papel<select id="alT"></select></label>
       <label>Avisame cuando<select id="alTipo"><option value="tir_mayor">la TIR sube por encima de (%)</option><option value="tir_menor">la TIR baja por debajo de (%)</option><option value="precio_menor">el precio baja de</option><option value="precio_mayor">el precio sube de</option></select></label>
       <label>Valor<input type="number" id="alVal" step="0.01"></label>
       <button type="button" class="rf-b" id="alAdd">Crear alerta</button>
      </div>
      <p class="small" id="alHint"></p>
      <div class="scroll"><table id="alTbl"><thead><tr><th>Alerta</th><th>Estado</th><th></th></tr></thead><tbody></tbody></table></div>
      <p class="small mute" style="margin-top:8px">Las alertas por TIR se convierten en el precio equivalente al momento de crearlas. Con el paso del tiempo esa equivalencia se corre un poco: si querés precisión, recreala cada tanto.</p>
     </div>
     <div class="pro" data-pb="ex" hidden>
      <h3>¿Tasa fija, CER o dólar? Lo que espera el mercado</h3>
      <p class="small mute">Si comparás una letra a tasa fija con un bono CER del mismo plazo, la diferencia de tasas te dice qué inflación ya está "en el precio". Lo mismo con el dólar linked y el dólar oficial. Si creés que la inflación (o el dólar) va a subir más que eso, conviene cubrirse; si va a subir menos, conviene la tasa fija.</p>
      <div class="row2">
       <label>Si invertís ($)<input type="number" id="exMonto" value="1000000" step="100000" min="0"></label>
       <label>Tu inflación mensual esperada (%)<input type="number" id="exInf" value="2.0" step="0.1"></label>
       <label>Tu suba del dólar mensual esperada (%)<input type="number" id="exDev" value="1.5" step="0.1"></label>
      </div>
      <h4 class="rf-sub">Tasa fija contra CER</h4>
      <div class="scroll"><table id="exCer"><thead><tr><th>Vence</th><th>Tasa fija</th><th>CER</th><th>Inflación que espera el mercado</th><th>Con tu escenario: tasa fija</th><th>Con tu escenario: CER</th><th>Conviene</th></tr></thead><tbody></tbody></table></div>
      <h4 class="rf-sub">CER contra TAMAR (2027 a 2029)</h4>
      <div class="scroll"><table id="exTam"><thead><tr><th>Vence</th><th>TAMAR o dual</th><th>CER</th><th>Inflación que hace empatar</th><th>Con tu escenario: TAMAR</th><th>Con tu escenario: CER</th><th>Conviene</th></tr></thead><tbody></tbody></table></div>
      <p class="small mute">La TAMAR se supone constante en el nivel actual. En los duales se compara la pata TAMAR: si la inflación termina siendo alta, el dual igual paga CER, así que no pierde contra el bono CER (salvo diferencias de precio).</p>
      <h4 class="rf-sub">Tasa fija contra dólar linked</h4>
      <div class="scroll"><table id="exDl"><thead><tr><th>Vence</th><th>Tasa fija</th><th>Dólar linked</th><th>Dólar oficial que espera el mercado</th><th>Con tu escenario: tasa fija</th><th>Con tu escenario: dólar linked</th><th>Conviene</th></tr></thead><tbody></tbody></table></div>
      <p class="small mute">Se compara cada bono con la letra a tasa fija de vencimiento más cercano (hasta 45 días de diferencia). Cálculo aproximado: el CER se ajusta con 10 días hábiles de rezago y el dólar linked con el dólar oficial A3500 de 3 días hábiles antes del pago. No incluye comisiones.</p>
     </div>
     <div class="pro" data-pb="arb" hidden>
      <h3>Arbitrajes: cuándo conviene cambiar de papel</h3>
      <p class="small mute">Comparaciones con los precios del día. Antes de operar, verificá precio y volumen en tu broker: algunos papeles operan poco y su último precio puede estar viejo.</p>
      <h4 class="rf-sub">1. Ley argentina contra ley Nueva York</h4>
      <p class="small mute">Mismo flujo de pagos, distinta ley. La diferencia de TIR es lo que el mercado paga por tener la ley argentina, que da menos protección legal.</p>
      <div class="scroll"><table id="arbLey"><thead><tr><th>Par</th><th>TIR ley argentina</th><th>TIR ley NY</th><th>Diferencia</th><th>Lectura</th></tr></thead><tbody></tbody></table></div>
      <h4 class="rf-sub">2. ¿Por qué bono conviene hacer el dólar MEP?</h4>
      <p class="small mute">Comprás el bono en pesos y lo vendés en dólares (o al revés). El dólar que resulta de cada bono es distinto: para comprar dólares conviene el más barato; para venderlos, el más caro.</p>
      <div class="scroll"><table id="arbMep"><thead><tr><th>Bono</th><th>Precio en pesos</th><th>Precio en dólares</th><th>Dólar MEP que resulta</th><th></th></tr></thead><tbody></tbody></table></div>
      <h4 class="rf-sub">3. Canje cable ↔ MEP: ¿con qué bono conviene pasar de dólar C a dólar D?</h4>
      <p class="small mute">Si cobrás dólares cable y los querés MEP (o al revés), en vez de canjearlos 1 a 1 podés comprar un bono en una moneda y venderlo en la otra. Ordenado de mejor a peor resultado. Mirá también la liquidez: en los bonos que operan poco, el precio puede no estar disponible por el monto que necesitás.</p>
      <div class="row2" style="margin-bottom:8px"><label>Quiero pasar <select id="cjDir"><option value="cd">de cable (C) a MEP (D)</option><option value="dc">de MEP (D) a cable (C)</option></select></label><label>Monto (US$) <input id="cjMonto" inputmode="decimal" value="10000"></label></div>
      <div class="scroll"><table id="arbCj"><thead><tr><th>Bono</th><th>Comprás</th><th>Vendés</th><th>Brecha</th><th>Recibís</th><th>Operado hoy (C / D)</th><th>Liquidez</th></tr></thead><tbody></tbody></table></div>
      <p class="small mute" id="cjNota"></p>
      <h4 class="rf-sub">4. ONs de la misma empresa que rinden más por el mismo plazo</h4>
      <p class="small mute">Si tenés la primera, podés pasarte a la segunda: misma empresa, plazo igual o más corto y más tasa.</p>
      <div class="scroll"><table id="arbOn"><thead><tr><th>Salir de</th><th>Entrar en</th><th>Duración</th><th>TIR</th><th>Ganás</th><th>Lámina de la nueva</th></tr></thead><tbody></tbody></table></div>
     </div>
     <div class="pro" data-pb="rp" hidden>
      <h3>Simulador: ¿qué pasa con tus bonos si el riesgo país sube o baja?</h3>
      <p class="small mute">Si el riesgo país baja 100 puntos, la TIR de los bonos baja más o menos 1% y su precio sube. Cuanto más largo el bono (más duración), más se mueve.</p>
      <div class="row2">
       <label>Riesgo país <b id="rpTxt"></b><input type="range" id="rpDelta" min="-400" max="400" step="25" value="-200" style="width:260px"></label>
       <label>Si tenés (USD)<input type="number" id="rpMonto" value="10000" step="1000" min="0"></label>
       <label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" id="rpOns"> Incluir ONs</label>
      </div>
      <div class="scroll"><table id="rpTbl"><thead><tr><th>Bono</th><th>Duración</th><th>TIR hoy</th><th>TIR nueva</th><th>Precio hoy</th><th>Precio nuevo</th><th>Variación</th><th>Con tu monto</th></tr></thead><tbody></tbody></table></div>
      <p class="small mute" style="margin-top:8px">Cálculo con todos los pagos futuros de cada bono. Supone que la TIR de todos se mueve lo mismo; en la práctica las ONs suelen moverse menos que los soberanos.</p>
     </div>
     <div class="pro" data-pb="lq" hidden>
      <h3>Liquidez por plazo</h3>
      <p class="small mute">Contanos cuánta plata tenés y cuándo la necesitás: te mostramos dónde ponerla para que esté disponible a tiempo.</p>
      <div class="row2">
       <label>Moneda<select id="lqMon"><option value="ARS">Pesos</option><option value="USD">Dólares</option></select></label>
       <label>Monto<input type="number" id="lqMonto" value="5000000" step="100000" min="0"></label>
       <label>La necesito el<input type="date" id="lqFecha"></label>
       <label id="lqInflBox">Inflación mensual esperada (%)<input inputmode="decimal" id="lqInfl" value="2" style="width:110px"></label>
      </div>
      <div class="scroll"><table id="lqTbl"><thead><tr><th>Opción</th><th>Tipo</th><th>Vence</th><th>Días</th><th>Rinde (anual)</th><th>Cobrás aprox.</th><th>Queda libre</th></tr></thead><tbody></tbody></table></div>
      <p class="small mute" style="margin-top:8px">Montos aproximados, ya descontada la comisión de compra (0,6%). Para bonos y ONs en dólares, el cálculo supone reinvertir los cupones a la misma tasa. En CER, el monto final depende de la inflación real.</p>
     </div>
       <div class="pro" data-pb="pf" hidden>
      <h3>¿Plazo fijo, caución, fondo o Lecap? Dónde rinden más tus pesos</h3>
      <p class="small mute">Comparamos las tasas de los bancos, la caución, los fondos money market (donde invierten las billeteras como Mercado Pago o Ualá) y las letras del Tesoro que vencen cerca del plazo que elegís.</p>
      <div class="row2">
       <label>Monto ($)<input type="number" id="tsMonto" value="1000000" step="100000" min="0"></label>
       <label>Plazo<select id="tsPlazo"><option value="30">30 días</option><option value="60">60 días</option><option value="90">90 días</option><option value="180">180 días</option></select></label>
      </div>
      <div class="scroll"><table id="tsTbl"><thead><tr><th>#</th><th>Opción</th><th>Tipo</th><th>TNA</th><th>TEA</th><th>Ganás en el plazo</th><th>A tener en cuenta</th></tr></thead><tbody></tbody></table></div>
      <p class="small mute" id="tsNota" style="margin-top:8px"></p>
       </div>
       <div class="pro" data-pb="pag" hidden>
      <h3>Próximos pagos: quién paga y cuándo</h3>
      <p class="small mute">Cupones y amortizaciones de todos los bonos soberanos y ONs en dólares, por cada 100 nominales. Los papeles que tenés cargados en Mi cartera aparecen marcados, con lo que vas a cobrar.</p>
      <div class="row2">
       <label>Mostrar<select id="pagDias"><option value="7">Esta semana</option><option value="15">Próximos 15 días</option><option value="30" selected>Próximos 30 días</option><option value="60">Próximos 60 días</option></select></label>
       <label>Papeles<select id="pagQue"><option value="">Todos</option><option value="sob">Solo soberanos</option><option value="on">Solo ONs</option><option value="mia">Solo mi cartera</option></select></label>
      </div>
      <div class="scroll"><table id="pagTbl"><thead><tr><th>Fecha</th><th>Papel</th><th>Emisor</th><th>Interés</th><th>Amortización</th><th>Total c/100 VN</th><th>Rinde hoy</th><th>Vos cobrás</th></tr></thead><tbody></tbody></table></div>
      <p class="small mute" id="pagNota" style="margin-top:8px"></p>
       </div>
     <div class="pro" data-pb="calc" hidden>
    <h3>Calculadora: precio ↔ TIR y sensibilidad</h3>
    <p class="small mute">Elegí un bono o una ON. Poné el precio al que lo comprarías y te dice qué TIR te queda, o poné la TIR que buscás y te dice a qué precio tenés que comprar. Abajo, cómo cambia el precio si la TIR sube o baja.</p>
    <div class="row2">
     <label>Papel<select id="kcT"></select></label>
     <label>Quiero calcular<select id="kcModo"><option value="p">la TIR, a partir de un precio</option><option value="y">el precio, a partir de una TIR</option></select></label>
     <label><span id="kcLbl">Precio</span><input inputmode="decimal" id="kcV" style="width:120px"></label>
     <label>Si invertís (USD)<input type="number" id="kcMonto" value="10000" step="1000" min="0"></label>
    </div>
    <p id="kcOut" style="margin:10px 0"></p>
    <h4 class="rf-sub">Sensibilidad: el precio si la TIR se mueve</h4>
    <div class="scroll"><table id="kcSens"><thead><tr><th>TIR</th><th>Cambio de TIR</th><th>Precio</th><th>Variación</th><th>Con tu monto</th></tr></thead><tbody></tbody></table></div>
    <p class="small mute" style="margin-top:8px">Precio por cada 100 VN, con todos los pagos futuros del papel. La variación es contra el precio de arriba.</p>
     </div>
     <div class="pro" data-pb="fci" hidden>
    <h3>Fondos comunes de inversión: dónde dejar la plata</h3>
    <p class="small mute">Los fondos más grandes de cada tipo, ordenados por lo que rindieron en los últimos 30 días, con su objetivo, el plazo para el que conviene y el perfil de inversor. El rendimiento pasado no asegura el futuro: sirve para comparar.</p>
    <div class="row2">
     <label>Tipo<select id="fciTipo"><option value="mm">Money market (rescate inmediato)</option><option value="rf">Renta fija</option><option value="rm">Renta mixta</option><option value="rv">Renta variable</option></select></label>
     <label>Moneda<select id="fciMon"><option value="ARS">Pesos</option><option value="USD">Dólares</option></select></label>
     <label>Objetivo<select id="fciObj"><option value="">Todos</option><option value="liq">Liquidez inmediata</option><option value="tasa">Ganarle al plazo fijo</option><option value="cer">Cubrirse de la inflación</option><option value="dl">Cubrirse del dólar oficial</option><option value="usd">Renta en dólares</option><option value="acc">Crecer con acciones</option></select></label>
     <label>Perfil<select id="fciPerf"><option value="">Todos</option><option>Conservador</option><option>Moderado</option><option>Agresivo</option></select></label>
     <label>Buscar<input id="fciQ" placeholder="fondo o administradora" style="width:200px"></label>
     <label>Si invertís<input type="number" id="fciMonto" value="1000000" step="100000" min="0"></label>
    </div>
    <div class="scroll"><table id="fciTbl"><thead><tr><th>#</th><th>Fondo</th><th>Rinde 30 días (TNA)</th><th>Rinde 7 días (TNA)</th><th>En 30 días ganarías</th><th>Objetivo</th><th>Plazo sugerido</th><th>Perfil</th><th>Rescate</th><th>Patrimonio</th></tr></thead><tbody></tbody></table></div>
    <p class="small mute" id="fciNota" style="margin-top:8px"></p>
     </div>
     <div class="pro" data-pb="xls" hidden>
    <h3>Descargar a Excel</h3>
    <p class="small mute">Bajá cualquier tabla con los precios y cálculos de este momento. El archivo se abre con Excel o Google Sheets.</p>
    <div class="row2" id="xlsBtns" style="flex-wrap:wrap;gap:8px">
     <button type="button" class="rf-b ghost" data-xls="tbl|Bonos_soberanos">Bonos soberanos</button>
     <button type="button" class="rf-b ghost" data-xls="ons|ONs">Obligaciones negociables</button>
     <button type="button" class="rf-b ghost" data-xls="pesos|Letras_tasa_fija">Letras y bonos a tasa fija</button>
     <button type="button" class="rf-b ghost" data-xls="cer|Bonos_CER">Bonos CER</button>
     <button type="button" class="rf-b ghost" data-xls="tamar|TAMAR_y_duales">TAMAR y duales</button>
     <button type="button" class="rf-b ghost" data-xls="calMes|Mi_cartera_cobros">Mi cartera: cobros por mes</button>
     <button type="button" class="rf-b ghost" data-xls="fciTbl|Fondos_comunes">Fondos comunes</button>
     <button type="button" class="rf-b ghost" data-xls="tsTbl|Tasas_plazo_fijo_y_Lecap">Plazo fijo, caución y Lecap</button>
     <button type="button" class="rf-b ghost" data-xls="pagTbl|Proximos_pagos">Próximos pagos</button>
    </div>
    <p class="small mute" id="xlsMsg"></p>
     </div>
    </div>
   </div>
  </div>
  <aside class="card rf-ficha" id="ficha">
   <h2 id="fTitle">Ficha</h2>
   <div class="kpis" id="fKpis"></div>
   <div class="ctl" style="margin-bottom:12px">
    <label>Calcular por<select id="modo"><option value="monto">Dinero disponible</option><option value="vn">Nominales en cartera</option></select></label>
    <label><span id="mLbl">Dinero disponible (USD)</span><input type="number" id="monto" value="1000" min="0" step="100"></label>
    <label>Comisión (%)<input inputmode="decimal" id="com" value="0,6" style="width:90px"></label>
    <label id="inflBox" hidden>Inflación mensual esperada (%)<input inputmode="decimal" id="infl" value="2" style="width:110px"></label>
   </div>
   <p class="small mute" id="fNominal"></p>
   <div class="scroll"><table id="flows"><thead><tr><th>Fecha</th><th>Interés</th><th>Amortización</th><th>Total c/100 VN</th><th>Residual</th><th id="cobH">Cobrás (USD)</th></tr></thead><tbody></tbody></table></div>
  </aside>
 </div>
 <div class="rf-pie" id="pie">
  <details>
   <summary>Pegar precios propios</summary>
   <p class="small mute">Un papel por línea: ticker y precio, separados por espacio, tab o punto y coma. Ejemplo: <code>GD30 61,20</code>. Sirve copiar desde una planilla.</p>
   <textarea id="paste" placeholder="GD30 61,20&#10;AL30 59,80&#10;S16F7 108,45"></textarea>
   <div class="ctl" style="margin-top:10px"><button type="button" class="rf-b" id="apply">Actualizar precios</button><button type="button" class="rf-b ghost" id="reset">Volver a precios publicados</button><span class="small mute" id="pasteMsg"></span></div>
  </details>
  <details>
   <summary>Supuestos y fuentes</summary>
   <ul class="small mute">
    <li>Flujos de los Bonares y Globales 2029–2046 según las condiciones del canje 2020 (cupones step-up, pagos 9/1 y 9/7). TIR contrastadas con pantalla de mercado del 30/11/2026: coinciden en los 11 bonos.</li><li>Pago final de T15E7 confirmado; el de T30A7, T31Y7 y T30J7 está estimado desde la TIR publicada (marca est.).</li>
    <li>Cupón corrido en base 30/360. TIR efectiva anual en base actual/365. Duración modificada = Macaulay / (1 + TIR).</li>
    <li>La fecha de liquidación por defecto es el próximo día hábil (no contempla feriados).</li>
    <li>Precios automáticos de IOL, cada 15 minutos durante la rueda.</li>
   </ul>
  </details>
  <div class="rf-firma"><span>Sección a cargo de <b>Silvio Giraudo</b>, Agente Productor CNV, dentro de la Terminal Absoluta.</span><span>Herramienta educativa: los precios pueden tener demora; verificá precio y volumen en tu broker antes de operar.</span></div>
 </div>
</div>`;

function arrancar() {
R.innerHTML = HTML.replace(/\bid="([\w-]+)"/g, 'id="rf-$1"');   // los ids se escriben como en la web de Silvio; acá llevan «rf-»
if (!document.getElementById("rf-css")) { const st = document.createElement("style"); st.id = "rf-css"; st.textContent = CSS; document.head.appendChild(st); }
const esc=v=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const D=(y,m,d)=>new Date(Date.UTC(y,m-1,d));
const fmtD=d=>d.toLocaleDateString('es-AR',{timeZone:'UTC',day:'2-digit',month:'2-digit',year:'numeric'});
const n2=(v,d=2)=>isFinite(v)?v.toLocaleString('es-AR',{minimumFractionDigits:d,maximumFractionDigits:d}):'–';
const pct=(v,d=2)=>isFinite(v)?n2(v*100,d)+'%':'–';
const parseNum=s=>{s=String(s).trim();if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');return parseFloat(s)};

/* =====================================================================
   1. DATOS
   ===================================================================== */
/* ---- definición de soberanos (canje 2020) ---- */
function semi(y1,m1,y2,m2){const o=[];let y=y1,m=m1;while(y<y2||(y===y2&&m<=m2)){o.push(D(y,m,9));if(m===1)m=7;else{m=1;y++}}return o}
function evenAmort(y1,m1,y2,m2){const ds=semi(y1,m1,y2,m2);return ds.map(d=>[d,100/ds.length])}
const STEP={
 '29':[[D(2020,9,4),1]],
 '30':[[D(2020,9,4),.125],[D(2021,7,9),.5],[D(2023,7,9),.75],[D(2027,7,9),1.75]],
 '35':[[D(2020,9,4),.125],[D(2021,7,9),1.125],[D(2022,7,9),1.5],[D(2023,7,9),3.625],[D(2024,7,9),4.125],[D(2027,7,9),4.75],[D(2028,7,9),5]],
 '38':[[D(2020,9,4),.125],[D(2021,7,9),2],[D(2022,7,9),3.875],[D(2023,7,9),4.25],[D(2024,7,9),5]],
 '41':[[D(2020,9,4),.125],[D(2021,7,9),2.5],[D(2022,7,9),3.5],[D(2029,7,9),4.875]],
 '46':[[D(2020,9,4),.125],[D(2021,7,9),1.125],[D(2022,7,9),1.5],[D(2023,7,9),3.625],[D(2024,7,9),4.125],[D(2027,7,9),4.375],[D(2028,7,9),5]]
};
const AMORT={
 '29':evenAmort(2025,1,2029,7),
 '30':[[D(2024,7,9),4],...semi(2025,1,2030,7).map(d=>[d,8])],
 '35':evenAmort(2031,1,2035,7),
 '38':evenAmort(2027,7,2038,1),
 '41':evenAmort(2028,1,2041,7),
 '46':evenAmort(2025,1,2046,7)
};
const MAT={'29':D(2029,7,9),'30':D(2030,7,9),'35':D(2035,7,9),'38':D(2038,1,9),'41':D(2041,7,9),'46':D(2046,7,9)};
function rateAt(k,start){let r=STEP[k][0][1];for(const [d,v] of STEP[k])if(start>=d)r=v;return r}
function buildFlows(k){
 const dates=semi(2021,7,MAT[k].getUTCFullYear(),MAT[k].getUTCMonth()+1);
 let res=100,prev=D(2021,1,9),out=[];
 for(const d of dates){
  const r=rateAt(k,prev)/100, cup=res*r/2;
  const am=(AMORT[k].find(a=>+a[0]===+d)||[0,0])[1];
  res=Math.max(0,res-am);
  out.push({d,start:prev,rate:r,cup,am,tot:cup+am,res});
  prev=d;
 }
 return out;
}
let PX_FECHA='30/11/2026 15:30',LIVE=false;
const SAMPLE={GD29:52.41,AL29:51.42,GD30:51.62,AL30:49.83,GD35:67.16,AL35:63.64,GD38:72.13,AE38:66.51,GD41:63.42,AL41:59.83,GD46:59.75};
const d360=(a,b)=>{let d1=Math.min(a.getUTCDate(),30),d2=b.getUTCDate();if(d1===30&&d2===31)d2=30;return (b.getUTCFullYear()-a.getUTCFullYear())*360+(b.getUTCMonth()-a.getUTCMonth())*30+(d2-d1)};
const BONDS=[];
for(const k of ['29','30','35','38','41','46']){
 const fl=buildFlows(k);
 BONDS.push({t:'GD'+k,ley:'NY',k,fl});
 if(k!=='46')BONDS.push({t:(k==='38'?'AE':'AL')+k,ley:'AR',k,fl});
}
/* Bonares bullet nuevos: capital íntegro al vencimiento */
const lastDay=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
function bullet(rate,freq,dates,start0){let prev=start0;const out=[];dates.forEach((d,i)=>{const last=i===dates.length-1,cup=100*rate/freq;out.push({d,start:prev,rate,cup,am:last?100:0,tot:cup+(last?100:0),res:last?0:100});prev=d});return out}
function monthly(y1,m1,mat,day){const ds=[];let y=y1,m=m1;while(true){const d=D(y,m,day==='last'?lastDay(y,m):Math.min(day,lastDay(y,m)));if(d>mat)break;ds.push(d);if(+d===+mat)break;m++;if(m>12){m=1;y++}}return ds}
MAT.AO27=D(2027,10,29);MAT.AO28=D(2028,10,31);MAT.AO29=D(2029,10,31);MAT.AN29=D(2029,11,30);
BONDS.push({t:'AO27',ley:'AR',k:'AO27',fl:bullet(.06,12,monthly(2026,1,MAT.AO27,29),D(2025,12,29))});
BONDS.push({t:'AO28',ley:'AR',k:'AO28',fl:bullet(.06,12,monthly(2026,1,MAT.AO28,'last'),D(2025,12,31))});
BONDS.push({t:'AO29',ley:'AR',k:'AO29',fl:bullet(.06,12,monthly(2026,8,MAT.AO29,'last'),D(2026,7,31))});
BONDS.push({t:'AN29',ley:'AR',k:'AN29',fl:bullet(.065,2,[D(2026,5,30),D(2026,11,30),D(2027,5,30),D(2027,11,30),D(2028,5,30),D(2028,11,30),D(2029,5,30),D(2029,11,30)],D(2025,12,12))});
Object.assign(SAMPLE,{AO27:102.4,AO28:80.4,AN29:73,AO29:72.65});
/* ===== ONs hard dollar (condiciones: Docta / avisos de emisión; precios D = dólar MEP) ===== */
const ONS_DEF=[
 {t:'YMCXD',e:'YPF',n:'YPF 2031',r:.0875,f:6,d1:'2027-03-11',mat:'2031-09-11',am:{'2029-09-11':20,'2030-09-11':20,'2031-09-11':60},ley:'NY',lam:1,p:108.9},
 {t:'YM34D',e:'YPF',n:'YPF 2034',r:.0825,f:6,d1:'2027-01-17',mat:'2034-01-17',am:{'2032-01-17':30,'2033-01-17':30,'2034-01-17':40},ley:'NY',lam:1,p:104.95},
 {t:'YM38D',e:'YPF',n:'YPF Clase 38 2027',r:.075,f:3,d1:'2027-01-22',mat:'2027-07-22',ley:'ARG',lam:100,p:103.6},
 {t:'YM39D',e:'YPF',n:'YPF Clase 39 2030',r:.0875,f:6,d1:'2027-01-22',mat:'2030-07-22',ley:'ARG',lam:100,p:109.5},
 {t:'YM43D',e:'YPF',n:'YPF Clase 43 2030',r:.055,f:6,d1:'2027-01-14',mat:'2030-04-14',ley:'ARG',lam:null,p:99.8},
 {t:'YM44D',e:'YPF',n:'YPF 2035',r:.0755,f:6,d1:'2027-06-18',prev:'2026-09-18',mat:'2035-06-18',ley:'NY',lam:null,p:97.52},
 {t:'VSCXD',e:'Vista',n:'Vista 2038',r:.07875,f:6,d1:'2027-04-08',mat:'2038-04-08',am:{'2036-04-08':33,'2037-04-08':33,'2038-04-08':34},ley:'NY',lam:1000,p:95.71},
 {t:'VSCVD',e:'Vista',n:'Vista 2033',r:.085,f:6,d1:'2027-06-10',mat:'2033-06-10',am:{'2031-06-10':33,'2032-06-10':33,'2033-06-10':34},ley:'NY',lam:1000,p:104.55},
 {t:'VSCRD',e:'Vista',n:'Vista Clase 26 2031',r:.0765,f:6,d1:'2027-04-10',mat:'2031-10-10',am:{'2029-10-10':33,'2030-10-10':33,'2031-10-10':34},ley:'ARG',lam:null,p:104.75},
 {t:'VSCPD',e:'Vista',n:'Vista Clase 24 2029',r:.08,f:6,d1:'2027-05-03',mat:'2029-05-03',am:{'2027-11-03':25,'2028-05-03':25,'2028-11-03':25,'2029-05-03':25},ley:'ARG',lam:null,p:108},
 {t:'MGCRD',e:'Pampa',n:'Pampa 2037',r:.0775,f:6,d1:'2027-05-14',mat:'2037-11-14',ley:'NY',lam:null,p:96.31},
 {t:'MGCOD',e:'Pampa',n:'Pampa 2034',r:.07875,f:6,d1:'2026-12-16',mat:'2034-12-16',ley:'NY',lam:10000,p:105.5},
 {t:'MGCMD',e:'Pampa',n:'Pampa 2031',r:.0795,f:6,d1:'2027-03-10',mat:'2031-09-10',ley:'NY',lam:null,p:108.7},
 {t:'MGCND',e:'Pampa',n:'Pampa Clase 22 2028',r:.0575,f:6,d1:'2027-04-04',mat:'2028-10-04',ley:'ARG',lam:1,p:102.65},
 {t:'MGCTD',e:'Pampa',n:'Pampa Clase 27 2029',r:.0549,f:6,d1:'2027-04-01',mat:'2029-04-01',ley:'ARG',lam:1,p:99.9},
 {t:'MGCVD',e:'Pampa',n:'Pampa Clase 29 2030',r:.065,f:6,d1:'2027-05-02',mat:'2030-11-02',ley:'ARG',lam:1,p:100.1},
 {t:'MGCQD',e:'Pampa',n:'Pampa Clase 25 2028',r:.0725,f:6,d1:'2027-02-06',mat:'2028-08-06',ley:'ARG',lam:1,p:109},
 {t:'IRCPD',e:'IRSA',n:'IRSA 2035',r:.08,f:6,d1:'2027-03-31',mat:'2035-03-31',am:{'2033-03-31':33,'2034-03-31':33,'2035-03-31':34},ley:'NY',lam:null,p:102},
 {t:'IRCOD',e:'IRSA',n:'IRSA Clase 23 2029',r:.0725,f:6,d1:'2027-01-23',mat:'2029-10-23',ley:'ARG',lam:1,p:106.3},
 {t:'IRCFD',e:'IRSA',n:'IRSA Clase 14 2028',r:.0875,f:6,d1:'2026-12-22',mat:'2028-06-22',am:{'2027-06-22':17.5,'2028-06-22':30},res:47.5,ley:'NY',lam:null,p:52.23},
 {t:'IRCJD',e:'IRSA',n:'IRSA Clase 18 2027',r:.07,f:6,d1:'2027-03-01',mat:'2027-03-01',ley:'ARG',lam:1,p:102.2},
 {t:'PLC3D',e:'Pluspetrol',n:'Pluspetrol Clase 3 2028',r:0.0725,f:6,d1:'2027-01-30',mat:'2028-04-30',ley:'ARG',lam:null,p:105.35},
 {t:'PLC7D',e:'Pluspetrol',n:'Pluspetrol 2037',r:0.0755,f:6,d1:'2027-03-30',mat:'2037-09-30',am:{'2035-09-30':33,'2036-09-30':33,'2037-09-30':34},prev:'2026-06-30',ley:'NY',lam:null,p:99.0},
 {t:'PLC5D',e:'Pluspetrol',n:'Pluspetrol Clase 5 2031',r:0.08125,f:6,d1:'2027-05-18',mat:'2031-05-18',ley:'NY',lam:null,p:104.9},
 {t:'PLC4D',e:'Pluspetrol',n:'Pluspetrol Clase 4 2032',r:0.085,f:6,d1:'2027-05-31',mat:'2032-05-31',ley:'NY',lam:null,p:105.1},
 {t:'TTCAD',e:'Tecpetrol',n:'Tecpetrol 2033',r:0.07625,f:6,d1:'2027-01-22',mat:'2033-01-22',am:{'2031-01-22':33,'2032-01-22':33,'2033-01-22':34},ley:'NY',lam:null,p:102.95},
 {t:'TTCDD',e:'Tecpetrol',n:'Tecpetrol Clase 12 2030',r:0.07625,f:6,d1:'2027-05-03',mat:'2030-11-03',ley:'ARG',lam:null,p:104.0},
 {t:'TTCBD',e:'Tecpetrol',n:'Tecpetrol Clase 11 2027',r:0.065,f:6,d1:'2027-04-16',mat:'2027-10-16',ley:'ARG',lam:null,p:103.75},
 {t:'NPCDD',e:'Central Puerto',n:'Central Puerto Clase D 2030',r:0.06,f:6,d1:'2027-04-30',mat:'2030-04-30',ley:'ARG',lam:null,p:96.4},
 {t:'NPCED',e:'Central Puerto',n:'Central Puerto Clase E 2029',r:0.055,f:6,d1:'2027-01-27',mat:'2029-07-27',ley:'ARG',lam:null,p:97.99},
 {t:'RUCED',e:'MSU Energy',n:'MSU Clase 13 2027',r:0.075,f:3,d1:'2027-01-30',mat:'2027-10-30',am:{'2027-07-30':50,'2027-10-30':50},ley:'ARG',lam:null,p:100.25},
 {t:'RUCDD',e:'MSU Energy',n:'MSU 2030',r:0.0975,f:6,d1:'2027-06-05',mat:'2030-12-05',am:{'2028-12-05':17.5,'2029-12-05':17.5,'2030-12-05':65},ley:'NY',lam:null,p:101.75},
 {t:'DNCAD',e:'Edenor',n:'Edenor 2033',r:0.095,f:6,d1:'2027-04-28',mat:'2033-04-28',am:{'2031-04-28':33.33,'2032-04-28':33.33,'2033-04-28':33.34},ley:'NY',lam:null,p:86.0},
 {t:'DNCBD',e:'Edenor',n:'Edenor Clase 11 2029',r:0.075,f:6,d1:'2027-01-03',mat:'2029-07-03',ley:'ARG',lam:null,p:87.09},
 {t:'TLCPD',e:'Telecom',n:'Telecom 2033',r:0.0925,f:6,d1:'2027-05-28',mat:'2033-05-28',am:{'2032-05-28':50,'2033-05-28':50},ley:'NY',lam:null,p:103.3},
 {t:'TLCTD',e:'Telecom',n:'Telecom 2036',r:0.085,f:6,d1:'2027-01-20',mat:'2036-01-20',am:{'2035-01-20':50,'2036-01-20':50},ley:'NY',lam:null,p:99.85},
 {t:'TLCMD',e:'Telecom',n:'Telecom 2031',r:0.095,f:6,d1:'2027-01-18',mat:'2031-07-18',am:{'2029-07-18':33,'2030-07-18':33,'2031-07-18':34},ley:'NY',lam:null,p:111.85},
 {t:'PN43D',e:'Pan American',n:'Pan American 2037',r:0.0775,f:6,d1:'2027-01-15',mat:'2037-01-15',am:{'2035-01-15':33,'2036-01-15':33,'2037-01-15':34},ley:'NY',lam:null,p:107.1},
 {t:'PN35D',e:'Pan American',n:'Pan American Clase 35 2029',r:0.07,f:6,d1:'2027-03-27',mat:'2029-09-27',ley:'ARG',lam:null,p:103.9},
 {t:'PN37D',e:'Pan American',n:'Pan American Clase 37 2028',r:0.0625,f:6,d1:'2027-05-13',mat:'2028-11-13',ley:'ARG',lam:null,p:103.4},
 {t:'TSC4D',e:'TGS',n:'TGS 2035',r:0.0775,f:6,d1:'2027-05-20',mat:'2035-11-20',ley:'NY',lam:null,p:98.4},
 {t:'TSC3D',e:'TGS',n:'TGS 2031',r:0.085,f:6,d1:'2027-01-24',mat:'2031-07-24',ley:'NY',lam:null,p:109.3},
 {t:'GN49D',e:'Genneia',n:'Genneia 2033',r:0.0775,f:6,d1:'2027-06-02',mat:'2033-12-02',am:{'2031-12-02':33,'2032-12-02':33,'2033-12-02':34},ley:'NY',lam:null,p:100.45},
 {t:'CACDD',e:'Capex',n:'Capex Clase 12 2029',r:0.0825,f:6,d1:'2027-06-04',mat:'2029-06-04',ley:'ARG',lam:null,p:98.9},
 {t:'CAC5D',e:'Capex',n:'Capex 2028',r:0.0925,f:6,d1:'2027-02-25',mat:'2028-08-25',am:{'2027-02-25':12.5,'2027-08-25':12.5,'2028-02-25':12.5,'2028-08-25':12.5},res:50,ley:'NY',lam:null,p:52.8}
];
const pD=s=>{const [y,m,d]=s.split('-').map(Number);return D(y,m,d)};
const addM=(dt,n)=>{const y=dt.getUTCFullYear(),m=dt.getUTCMonth()+n,day=dt.getUTCDate();const ld=new Date(Date.UTC(y,m+1,0)).getUTCDate();return new Date(Date.UTC(y,m,Math.min(day,ld)))};
function onFlows(o){const mat=pD(o.mat),ds=[];let d=pD(o.d1),k=0;while(d<mat){ds.push(d);k++;d=addM(pD(o.d1),o.f*k)}ds.push(mat);
 let prev=o.prev?pD(o.prev):addM(pD(o.d1),-o.f),res=o.res??100;const out=[];
 for(const x of ds){const key=x.toISOString().slice(0,10),cup=res*o.r*((x-prev)/864e5)/365;let am=o.am?(o.am[key]||0):0;if(+x===+mat)am=res;res=Math.max(0,res-am);out.push({d:x,start:prev,rate:o.r,cup,am,tot:cup+am,res});prev=x}
 return out}
const ONS=ONS_DEF.map(o=>{MAT[o.t]=pD(o.mat);SAMPLE[o.t]=o.p;return{t:o.t,ley:o.ley,k:o.t,fl:onFlows(o),on:o}});
const PESOS=[
 {t:'T15E7',tipo:'BONCAP',v:D(2027,1,15),f:161.104,p:156.65},
 {t:'S16F7',tipo:'LECAP',v:D(2027,2,16),f:105.668,p:101.428},
 {t:'T30A7',tipo:'BONCAP',v:D(2027,4,30),f:157.33,p:140.98,est:1},
 {t:'T31Y7',tipo:'BONCAP',v:D(2027,5,31),f:151.58,p:132.282,est:1},
 {t:'T30J7',tipo:'BONCAP',v:D(2027,6,30),f:156.06,p:132.8,est:1},
 {t:'S16L7',tipo:'LECAP',v:D(2027,7,16),f:120.444,p:103.0},
 {t:'TMG28',tipo:'TAMAR',v:D(2028,8,31),f:205.848,p:109.5,est:1}
];
/* CER: base = CER inicial de emisión (cada 100 VN se paga 100 x CER(vto-10)/base) */
const CER=[
 {t:'TZXM7',tipo:'BONCER',v:D(2027,3,31),b:361.3176,p:240.15},
 {t:'TZXA7',tipo:'LECER',v:D(2027,4,30),b:651.8981,p:132.10},
 {t:'TZXY7',tipo:'LECER',v:D(2027,5,31),b:659.6789,p:129.80},
 {t:'TZX27',tipo:'BONCER',v:D(2027,6,30),b:200.3880,p:425.75},
 {t:'TZXS7',tipo:'LECER',v:D(2027,9,30),b:723.0600,p:114.95},
 {t:'TZXO7',tipo:'BONCER',v:D(2027,10,29),b:791.4897,p:104.00,est:1},
 {t:'TZXD7',tipo:'BONCER',v:D(2027,12,15),b:271.0476,p:293.30},
 {t:'TZXM8',tipo:'LECER',v:D(2028,3,31),b:723.0600,p:104.75},
 {t:'TZX28',tipo:'BONCER',v:D(2028,6,30),b:200.3880,p:366.35},
 {t:'TZXS8',tipo:'LECER',v:D(2028,9,29),b:723.0600,p:98.86,est:1},
 {t:'TZXD8',tipo:'BONCER',v:D(2028,12,15),b:791.4897,p:90.74},
 {t:'TZXM9',tipo:'LECER',v:D(2029,3,30),b:723.0600,p:96.50,est:1},
 {t:'TX28',tipo:'BONCER 2,25%',v:D(2028,11,9),b:22.5438,p:1429,cup:.0225,prev:D(2026,11,9),pagos:[[D(2027,5,9),10],[D(2027,11,9),10],[D(2028,5,9),10],[D(2028,11,9),10]],res:40,est:1}
];
let CERSER=null,CER_DEF={f:'11/12/2026',v:877.5};
const PEND=[
 ['Lámina mínima','Falta confirmar la lámina de varias ONs (figuran como "a confirmar").'],
 ['Bonos CER con cupón','TX28, TX31, DICP, PARP, CUAP: pagan cupón y amortizan; se suman en la próxima etapa.'],
 ['TMG28 (TAMAR)','Pago final estimado con la TAMAR actual: si la tasa cambia, cambia lo que paga.'],
 ['Duales TAMAR / CER','TXMJ8, TXMD8, TXMJ9, TXMD9, TXMJ0, TTD26: pagan lo que más rinda entre dos tasas; van con escenarios en el plan Pro.'],
 ['Calificaciones','Se cargan a mano desde FIX / Moody\'s Local / S&P.']
];
const CALIF={'YPF':'AAA(arg)','Vista':'AAA(arg)','Pampa':'AAA(arg)','IRSA':'AAA(arg)','Pluspetrol':'AAA(arg)','Tecpetrol':'AAA(arg)','Pan American':'AAA(arg)','Central Puerto':'AAA(arg)','Telecom':'AAA(arg)','Capex':'AA(arg)','MSU Energy':'AA-(arg)','Edenor':'A+(arg)'};
/* TAMAR y duales: vt0 = valor técnico al 21/12/2026; g = capitalización mensual implícita (TAMAR actual + margen) */
const TAMARS=[
 {t:'TMF27',tipo:'TAMAR',v:D(2027,2,26),vt0:131.119,g:.02245,p:131.348},
 {t:'TML27',tipo:'TAMAR',v:D(2027,7,30),vt0:116.374,g:.02304,p:115.65},
 {t:'TMG27',tipo:'TAMAR',v:D(2027,8,31),vt0:126.907,g:.02237,p:125.25},
 {t:'TMF28',tipo:'TAMAR',v:D(2028,2,25),vt0:127.963,g:.02281,p:119},
 {t:'TMG28',tipo:'TAMAR',v:D(2028,8,31),vt0:129.095,g:.02323,p:111.4},
 {t:'TXMJ8',tipo:'Dual CER/TAMAR',v:D(2028,6,30),vt0:122.011,g:.02083,p:105.35},
 {t:'TXMD8',tipo:'Dual CER/TAMAR',v:D(2028,12,15),vt0:120.533,g:.02111,p:97.6},
 {t:'TXMJ9',tipo:'Dual CER/TAMAR',v:D(2029,6,29),vt0:123.478,g:.01864,p:96.72},
 {t:'TXMD9',tipo:'Dual CER/TAMAR',v:D(2029,12,14),vt0:124.081,g:.02099,p:91.69},
 {t:'TXMJ0',tipo:'Dual CER/TAMAR',v:D(2030,6,28),vt0:126.294,g:.02095,p:88.45}];
const TAM_REF=D(2026,12,21);
let A3500=null;const EXTRA={D31M7:{tipo:'Dólar linked',v:'2027-03-31',rTxt:'≈ 5,4% + dólar oficial (licit. dic-26)'},TMVE8:{tipo:'Dual TAMAR/DL',v:'2028-01-31',rTxt:'el mayor: TAMAR o dólar + ≈ 6,6% (licit.)'}};const TIPO_EXTRA={};
const COMP_COL={'Dólar linked':'#9fe0e0','Dual TAMAR/DL':'#ffe08f','Tasa fija':'#8fd3ff','CER':'#c9b8ff','TAMAR':'#ffd18f','ON USD':'#ff9ab5','Soberano USD':'#b7f0c8'};
const SEM={verde:['g','Verde · puede pagar con holgura'],amarillo:['a','Amarillo · seguirla de cerca'],rojo:['r','Rojo · riesgo de no pago']};

/* =====================================================================
   2. CÁLCULOS
   ===================================================================== */
function cerRef(s){ /* CER de 10 días hábiles antes de la liquidación */
 let d=new Date(s),n=0;while(n<10){d.setUTCDate(d.getUTCDate()-1);if(![0,6].includes(d.getUTCDay()))n++}
 if(!CERSER)return{v:CER_DEF.v,f:CER_DEF.f,ok:false};
 const key=d.toISOString().slice(0,10);let best=null;
 for(const [f,v] of Object.entries(CERSER))if(f<=key&&(!best||f>best[0]))best=[f,v];
 return best?{v:+best[1],f:best[0].split('-').reverse().join('/'),ok:true}:{v:CER_DEF.v,f:CER_DEF.f,ok:false};
}
function cerCalc(q,s,Pov){const c=cerRef(s),P=Pov??pp[q.t]??q.p,d=Math.round((q.v-s)/864e5);
 if(!(P>0&&d>0))return null;
 if(q.pagos){ /* bono CER con cupón: flujos reales (en unidades del CER inicial) */
  const coef=c.v/q.b;let res=q.res,prev=q.prev;const fl=[];
  for(const [dt,am] of q.pagos){if(dt<=s){res-=am;prev=dt;continue}fl.push({d:dt,cup:res*q.cup/2,am,res0:res});res-=am}
  const acc=(fl.length?fl[0].res0:0)*q.cup*d360(prev,s)/360,vt=coef*((fl.length?fl[0].res0:0)+acc),Pr=P/coef;
  const cfs=fl.map(f=>({t:(f.d-s)/864e5/365,c:f.cup+f.am}));const pv=r=>cfs.reduce((a,x)=>a+x.c/Math.pow(1+r,x.t),0);
  let lo=-.5,hi=3;for(let i=0;i<100;i++){const m=(lo+hi)/2;if(pv(m)>Pr)lo=m;else hi=m}const r=(lo+hi)/2;
  const mac=cfs.reduce((a,x)=>a+x.t*x.c/Math.pow(1+r,x.t),0)/Pr;return{P,d,vt,r,par:P/vt,md:mac/(1+r),c,coef,fl}}
 const vt=100*c.v/q.b,r=Math.pow(vt/P,365/d)-1;return{P,d,vt,r,par:P/vt,md:d/365/(1+r),c}}

/* ---- estado ---- */
let prices={},vf={},pp={},sel='GD30';
try{const s=JSON.parse(localStorage.getItem('ta-rf-state')||'{}');prices=s.prices||{};vf=s.vf||{};pp=s.pp||{}}catch(e){}
const save=()=>{try{localStorage.setItem('ta-rf-state',JSON.stringify({prices,vf,pp}))}catch(e){}};
const priceOf=t=>prices[t]??SAMPLE[t];
function nextBiz(d){d=new Date(d);do{d.setUTCDate(d.getUTCDate()+1)}while([0,6].includes(d.getUTCDay()));return d}
const now=new Date();const today=D(now.getFullYear(),now.getMonth()+1,now.getDate());
$('#liq').value=nextBiz(today).toISOString().slice(0,10);
const liq=()=>{const v=$('#liq').value.split('-').map(Number);return v.length===3&&v[0]?D(v[0],v[1],v[2]):nextBiz(today)};

function analyze(b,P,s){
 const fut=b.fl.filter(f=>f.d>s);
 if(!fut.length||!(P>0))return null;
 const cur=fut[0];const resNow=cur.res+cur.am;
 const acc=resNow*cur.rate*d360(cur.start,s)/360;
 const vt=resNow+acc;
 const cfs=fut.map(f=>({t:(f.d-s)/864e5/365,c:f.tot}));
 const pv=r=>cfs.reduce((a,x)=>a+x.c/Math.pow(1+r,x.t),0);
 let lo=-.5,hi=3;for(let i=0;i<120;i++){const m=(lo+hi)/2;if(pv(m)>P)lo=m;else hi=m}
 const y=(lo+hi)/2;
 const mac=cfs.reduce((a,x)=>a+x.t*x.c/Math.pow(1+y,x.t),0)/P;
 return{y,md:mac/(1+y),par:P/vt,vt,acc,res:resNow,rate:cur.rate,next:cur,fut,cy:resNow*cur.rate/P};
}
function tamCalc(q,s){const P=pp[q.t]??q.p,d=Math.round((q.v-s)/864e5);if(!(P>0&&d>0))return null;
 const m0=(s-TAM_REF)/864e5/30.4167,vt=q.vt0*Math.pow(1+q.g,m0),F=q.vt0*Math.pow(1+q.g,(q.v-TAM_REF)/864e5/30.4167),r=Math.pow(F/P,365/d)-1;
 return{P,d,vt,F,r,tem:Math.pow(1+r,30/365)-1,par:P/vt}}
function pvAt(a,y,s){return a.fut.reduce((t,f)=>t+f.tot/Math.pow(1+y,(f.d-s)/864e5/365),0)}

/* =====================================================================
   3. PANTALLA
   ===================================================================== */
/* ---- tabla de soberanos ---- */
function visible(){const l=$('#ley').value;return BONDS.filter(b=>l==='all'||b.ley===l)}
function renderTable(){
 const s=liq();
 $('#tbl tbody').innerHTML=visible().map(b=>{
  const a=analyze(b,priceOf(b.t),s);b.a=a;
  return `<tr data-t="${b.t}" class="${b.t===sel?'sel':''}"><td class="tk">${b.t} <span class="tag">${b.ley}</span></td>
  <td><input inputmode="decimal" data-p="${b.t}" value="${n2(priceOf(b.t))}" aria-label="Precio ${b.t}"></td>
  <td>${SOBARS[b.t]?'$ '+n2(SOBARS[b.t],0):'<span class="mute">–</span>'}</td>
  <td class="pos">${a?pct(a.y):'–'}</td><td>${a?n2(a.md):'–'}</td><td>${a?pct(a.par,1):'–'}</td>
  <td>${a?n2(a.vt):'–'}</td><td>${a?n2(a.acc,3):'–'}</td><td>${a?n2(a.res):'–'}</td><td>${a?pct(a.rate,3):'–'}</td>
  <td>${a?fmtD(a.next.d):'–'}</td><td>${fmtD(MAT[b.k])}</td></tr>`}).join('');
 const src=Object.keys(prices).length?`Algunos precios cargados por vos; el resto son del ${PX_FECHA}.`:LIVE?`Precios D (dólar MEP) de IOL, actualizados el ${PX_FECHA}. Se actualizan cada 15 minutos durante la rueda.`:`Precios D (dólar MEP) del ${PX_FECHA}.`;
 $('#srcNote').textContent=src;$('#srcNote').className='small '+(LIVE&&!Object.keys(prices).length?'mute':'warn');
}

/* ---- curva (colores de la Terminal: NY celeste, AR naranja) ---- */
const svg=$('#curve');
function drawCurve(){
 const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;
 const pts=visible().filter(b=>b.a);
 if(!pts.length){svg.innerHTML='';return}
 const m={l:56,r:120,t:28,b:48};
 const xs=pts.map(p=>p.a.md),ys=pts.map(p=>p.a.y*100);
 const x0=0,x1=Math.ceil(Math.max(...xs)+1);
 const y0=Math.floor(Math.min(...ys)-1),y1=Math.ceil(Math.max(...ys)+1);
 const X=v=>m.l+(v-x0)/(x1-x0)*(W-m.l-m.r),Y=v=>H-m.b-(v-y0)/(y1-y0)*(H-m.t-m.b);
 const small=W<520;let g='';const AX='style="fill:var(--tx3)"';
 for(let v=y0;v<=y1;v++){g+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" style="stroke:var(--ln)"/>`;if(!small||v%2===0)g+=`<text x="${m.l-10}" y="${Y(v)+4}" ${AX} font-size="12" text-anchor="end">${v}%</text>`}
 for(let v=0;v<=x1;v+=small?2:1)g+=`<text x="${X(v)}" y="${H-m.b+20}" ${AX} font-size="12" text-anchor="middle">${v}</text>`;
 g+=`<text x="${(W-m.r+m.l)/2}" y="${H-8}" ${AX} font-size="12" text-anchor="middle" style="fill:var(--tx3);font-family:var(--sans)">Duración modificada (años)</text>`;
 g+=`<text x="${m.l}" y="16" ${AX} font-size="12">TIR</text>`;
 const boxes=[],labels=[];
 const hit=(b)=>boxes.some(o=>b.x<o.x+o.w&&b.x+b.w>o.x&&b.y<o.y+o.h&&b.y+b.h>o.y);
 const place=(txt,cx,cy,w,pref,col,bold,anchorLeft)=>{
  const offs=pref==='up'?[[0,-12],[0,22],[0,-28],[0,38],[36,5],[-36,5]]:[[0,22],[0,-12],[0,38],[0,-28],[36,5],[-36,5]];
  for(const [dx,dy] of offs){const x=anchorLeft?cx+10+dx:cx+dx-w/2,b={x,y:cy+dy-12,w,h:15};
   if(!hit(b)&&x>m.l-4&&x+w<W-4){boxes.push(b);labels.push(`<text x="${x}" y="${cy+dy}" style="fill:${col}" font-size="12"${bold?' font-weight="600"':''}>${txt}</text>`);return}}
 };
 const series=[['NY','var(--rf-ny)','Globales (NY)'],['AR','var(--rf-ar)','Bonares (AR)']];
 for(const p of pts)boxes.push({x:X(p.a.md)-6,y:Y(p.a.y*100)-6,w:12,h:12});
 for(const [ley,col] of series){
  const s=pts.filter(p=>p.ley===ley).sort((a,b)=>a.a.md-b.a.md);if(!s.length)continue;
  g+=`<polyline fill="none" style="stroke:${col}" stroke-width="2" opacity=".55" points="${s.map(p=>X(p.a.md)+','+Y(p.a.y*100)).join(' ')}"/>`;
  for(const p of s){const cx=X(p.a.md),cy=Y(p.a.y*100);
   g+=`<circle cx="${cx}" cy="${cy}" r="${p.t===sel?7:5}" style="fill:${col};stroke:var(--bg2);cursor:pointer" stroke-width="2" data-t="${p.t}"/>`;
   if(!small||p.t===sel)place(p.t,cx,cy,p.t.length*8.5,ley==='NY'?'up':'down','var(--tx1)')}
 }
 for(const [ley,col,name] of series){const s=pts.filter(p=>p.ley===ley).sort((a,b)=>a.a.md-b.a.md);if(!s.length)continue;
  const l=s[s.length-1];place(name,X(l.a.md),Y(l.a.y*100),name.length*7.6,ley==='NY'?'down':'up',col,1,1)}
 svg.innerHTML=g+labels.join('');
}
const ro=new ResizeObserver(drawCurve);ro.observe(svg);

/* ---- ficha ---- */
const VAL={USD:{monto:1000,vn:1000},ARS:{monto:1000000,vn:1000000}};let curCur='USD';
const kp=arr=>arr.map(([k,v])=>`<div class="kpi"><b>${v}</b><span>${k}</span></div>`).join('');
const modo=()=>$('#modo').value;
const comK=()=>Math.max(0,parseNum($('#com').value)||0)/100;
const sym=()=>curCur==='USD'?'USD':'$';
function syncInput(){const m=modo();$('#monto').value=VAL[curCur][m];$('#monto').step=m==='vn'?100:(curCur==='USD'?100:100000);$('#mLbl').textContent=m==='vn'?'Nominales (VN) en cartera':`Dinero disponible (${sym()})`;$('#cobH').textContent=`Cobrás (${sym()})`}
function setCur(c){if(c===curCur)return;curCur=c;syncInput()}
/* cantidad de VN, inversión total y comisión según el modo */
function qty(P){const k=comK(),v=Math.max(0,parseNum($('#monto').value)||0);
 if(modo()==='vn'){const base=v*P/100,com=base*k;return{vn:v,inv:base+com,com}}
 const vn=v/(P*(1+k))*100;return{vn,inv:v,com:v-v/(1+k)}}
function resumen(q,cobro){const s=sym(),k=n2(comK()*100,2);
 const a=modo()==='vn'?`Con ${n2(q.vn,0)} VN en cartera. Comprarlos hoy costaría ${s} ${n2(q.inv)} (incluye ${k}% de comisión: ${s} ${n2(q.com)}).`:`Con ${s} ${n2(q.inv,0)} comprás unos ${n2(q.vn,0)} VN, descontando ${k}% de comisión (${s} ${n2(q.com)}).`;
 return a+` Cobrás en total ${s} ${n2(cobro)}: ganancia neta de ${s} ${n2(cobro-q.inv)} (${pct(cobro/q.inv-1)}).`}
function renderFichaPesos(q){
 setCur('ARS');const s=liq(),F=vf[q.t]??q.f,P=pp[q.t]??q.p,d=Math.round((q.v-s)/864e5);
 $('#fTitle').textContent=`Ficha ${q.t} · ${q.tipo} tasa fija en pesos`;
 if(!(F>0&&P>0&&d>0)){$('#fKpis').innerHTML='';$('#fNominal').textContent=!(F>0)?'Falta el pago final de esta letra: cargalo en la tabla de pesos para ver su flujo.':(!(P>0)?'Falta el precio de esta letra.':'La letra ya venció para esta fecha de liquidación.');$('#flows tbody').innerHTML='';return}
 const g=F/P,gN=F/(P*(1+comK()));
 $('#fKpis').innerHTML=kp([['TIREA',pct(Math.pow(g,365/d)-1)],['TIREA neta de comisión',pct(Math.pow(gN,365/d)-1)],['TEM',pct(Math.pow(g,30/d)-1)],['TNA',pct((g-1)*365/d)],['Días al vencimiento',d],['Precio',n2(P,3)],['Pago final',n2(F,3)]]);
 const qq=qty(P),c=F*qq.vn/100;
 $('#fNominal').textContent=resumen(qq,c);
 $('#flows tbody').innerHTML=`<tr><td>${fmtD(q.v)}</td><td>${n2(F-100,3)}</td><td>100,000</td><td>${n2(F,3)}</td><td>0,00</td><td>${n2(c)}</td></tr><tr><td class="tk">Total</td><td></td><td></td><td></td><td></td><td class="tk">${n2(c)}</td></tr>`;
}
function renderFichaCER(q){
 setCur('ARS');$('#inflBox').hidden=false;const s=liq(),a=cerCalc(q,s);
 $('#fTitle').textContent=`Ficha ${q.t} · ${q.tipo} ajusta por CER`;
 if(!a){$('#fKpis').innerHTML='';$('#fNominal').textContent='Falta el precio o el bono ya venció para esta fecha.';$('#flows tbody').innerHTML='';return}
 const k=comK(),rN=a.fl?cerCalc(q,s,a.P*(1+k)).r:Math.pow(a.vt/(a.P*(1+k)),365/a.d)-1,pi=(parseNum($('#infl').value)||0)/100;
 const fin=a.vt*Math.pow(1+pi,a.d/30.4); /* capital ajustado proyectado al vencimiento */
 $('#fKpis').innerHTML=kp([['TIR real',pct(a.r)],['TIR real neta de comisión',pct(rN)],['Paridad',pct(a.par,1)],['Valor técnico',n2(a.vt,2)],['Dur. modificada',n2(a.md)],['Días al vencimiento',a.d],['Precio',n2(a.P,2)]]);
 const qq=qty(a.P);
 if(a.fl){let tot=0;const rows=a.fl.map(f=>{const g=a.coef*Math.pow(1+pi,(f.d-s)/864e5/30.4),i=f.cup*g,am=f.am*g,c=(i+am)*qq.vn/100;tot+=c;return `<tr><td>${fmtD(f.d)}</td><td>${n2(i,3)}</td><td>${n2(am,3)}</td><td>${n2(i+am,3)}</td><td>${n2(f.res0-f.am,2)}</td><td>${n2(c)}</td></tr>`}).join('');
  $('#flows tbody').innerHTML=rows+`<tr><td class="tk">Total estimado</td><td></td><td></td><td></td><td></td><td class="tk">${n2(tot)}</td></tr>`;
  $('#fNominal').textContent=resumen(qq,tot)+` Proyección con inflación de ${n2(pi*100,1)}% mensual: los montos dependen de la inflación real.`;return}
 const c=fin*qq.vn/100;
 $('#fNominal').textContent=resumen(qq,c)+` Proyección con inflación de ${n2(pi*100,1)}% mensual: el monto final depende de la inflación real.`;
 $('#flows tbody').innerHTML=`<tr><td>${fmtD(q.v)}</td><td>0,000</td><td>${n2(fin,3)}</td><td>${n2(fin,3)}</td><td>0,00</td><td>${n2(c)}</td></tr><tr><td class="tk">Total estimado</td><td></td><td></td><td></td><td></td><td class="tk">${n2(c)}</td></tr>`;
}
function renderFicha(){
 $('#inflBox').hidden=true;
 const qc=CER.find(x=>x.t===sel);if(qc)return renderFichaCER(qc);
 const q=PESOS.find(x=>x.t===sel);if(q)return renderFichaPesos(q);
 setCur('USD');
 const b=BONDS.find(x=>x.t===sel)||ONS.find(x=>x.t===sel);const P=b&&priceOf(b.t),a=b&&analyze(b,P,liq());
 $('#fTitle').textContent=b?(b.on?`Ficha ${b.t} · ON ${b.on.n} · ley ${b.on.ley==='NY'?'Nueva York':'argentina'} · lámina mínima ${b.on.lam?n2(b.on.lam,0):'a confirmar'}`:`Ficha ${b.t} · ley ${b.ley==='NY'?'Nueva York':'argentina'}`):'Ficha';
 if(!a){$('#fKpis').innerHTML='';$('#flows tbody').innerHTML='';return}
 const aN=analyze(b,P*(1+comK()),liq());
 $('#fKpis').innerHTML=kp([['TIR',pct(a.y)],['TIR neta de comisión',aN?pct(aN.y):'–'],['Dur. modificada',n2(a.md)],['Paridad',pct(a.par,1)],['Current yield',pct(a.cy)],['Precio',n2(P)],['Vence',fmtD(MAT[b.k])]]);
 const qq=qty(P);let tot=0;
 const rows=a.fut.map(f=>{const c=f.tot*qq.vn/100;tot+=c;return `<tr><td>${fmtD(f.d)}</td><td>${n2(f.cup,3)}</td><td>${n2(f.am,3)}</td><td>${n2(f.tot,3)}</td><td>${n2(f.res)}</td><td>${n2(c)}</td></tr>`}).join('');
 $('#flows tbody').innerHTML=rows+`<tr><td class="tk">Total</td><td></td><td></td><td></td><td></td><td class="tk">${n2(tot)}</td></tr>`;
 $('#fNominal').textContent=resumen(qq,tot);
}

/* ---- pesos, CER, ONs y TAMAR ---- */
function renderPesos(){
 const s=liq();
 $('#pesos tbody').innerHTML=PESOS.map(p=>{
  const d=Math.round((p.v-s)/864e5),F=vf[p.t]??p.f,P=pp[p.t]??p.p;let r=['–','–','–'];
  if(F>0&&P>0&&d>0){const g=F/P;r=[pct((g-1)*365/d),pct(Math.pow(g,30/d)-1),pct(Math.pow(g,365/d)-1)]}
  return `<tr data-pt="${p.t}" class="${p.t===sel?'sel':''}"><td class="tk">${p.t} <span class="tag">${p.tipo}</span>${p.est&&!vf[p.t]?' <span class="tag" title="Pago final estimado desde la TIR publicada; confirmar con prospecto">est.</span>':''}</td><td>${fmtD(p.v)}</td>
  <td><input inputmode="decimal" data-vf="${p.t}" value="${F?n2(F,3):''}" placeholder="completar" aria-label="Pago final ${p.t}"></td>
  <td><input inputmode="decimal" data-pp="${p.t}" value="${P?n2(P,3):''}" placeholder="precio" aria-label="Precio ${p.t}"></td>
  <td>${d}</td><td>${r[0]}</td><td class="pos">${r[1]}</td><td>${r[2]}</td></tr>`}).join('');
 $('#pend').innerHTML=PEND.map(([a,b])=>`<p class="small"><b>${esc(a)}.</b> <span class="mute">${esc(b)}</span></p>`).join('');
}
function renderCER(){const s=liq();let c0=null;
 $('#cer tbody').innerHTML=CER.map(q=>{const a=cerCalc(q,s);if(a)c0=a.c;
  return `<tr data-ct="${q.t}" class="${q.t===sel?'sel':''}"><td class="tk">${q.t} <span class="tag">${q.tipo}</span>${q.est?' <span class="tag" title="Dato estimado; confirmar con prospecto">est.</span>':''}</td><td>${fmtD(q.v)}</td>
  <td><input inputmode="decimal" data-pp="${q.t}" value="${a?n2(a.P,2):''}" aria-label="Precio ${q.t}"></td>
  <td>${a?n2(a.vt,2):'–'}</td><td>${a?pct(a.par,1):'–'}</td><td class="pos">${a?pct(a.r):'–'}</td><td>${a?n2(a.md):'–'}</td><td>${a?a.d:'–'}</td></tr>`}).join('');
 if(c0)$('#cerNote').textContent=c0.ok?`CER usado: ${n2(c0.v,4)} (${c0.f}, BCRA).`:`CER usado: ${n2(c0.v,1)} aprox. del ${c0.f}; se actualiza solo cuando llegue el dato del BCRA.`;
}
function renderONs(){const s=liq(),emp=$('#onEmp').value;
 $('#ons tbody').innerHTML=ONS.filter(b=>!emp||b.on.e===emp).map(b=>{const P=priceOf(b.t),a=analyze(b,P,s);
  return `<tr data-on="${b.t}" class="${b.t===sel?'sel':''}"><td class="tk">${b.t}</td><td style="font-family:var(--sans)">${esc(b.on.e)}</td><td>${CALIF[b.on.e]?`<span class="calif">${CALIF[b.on.e]}</span>`:'<span class="mute">a confirmar</span>'}</td>
  <td><input inputmode="decimal" data-p="${b.t}" value="${n2(P)}" aria-label="Precio ${b.t}"></td>
  <td>${ONSARS[b.t]?'$ '+n2(ONSARS[b.t],0):'<span class="mute">–</span>'}</td><td>${ONSARS[b.t]&&P>0?'$ '+n2(ONSARS[b.t]/P,0):'<span class="mute">–</span>'}</td>
  <td class="pos">${a?pct(a.y):'–'}</td><td>${a?n2(a.md):'–'}</td><td>${a?pct(a.par,1):'–'}</td><td>${pct(b.on.r,2)}</td>
  <td>${b.on.lam?n2(b.on.lam,0):'<span class="mute">a confirmar</span>'}</td><td>${b.on.ley}</td><td>${a?fmtD(a.next.d):'–'}</td><td>${fmtD(MAT[b.t])}</td></tr>`}).join('');}
function renderTamar(){const s=liq();$('#tamar tbody').innerHTML=TAMARS.map(q=>{const a=tamCalc(q,s);const fd=q.v.toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'});
 return `<tr><td class="tk">${q.t}</td><td style="font-family:var(--sans)">${q.tipo}</td><td>${fd}</td><td>${a?n2(a.P,2):'–'}</td><td>${a?n2(a.vt,2):'–'}</td><td>${a?pct(a.par,1):'–'}</td><td><b>${a?pct(a.r):'–'}</b></td><td>${a?pct(a.tem):'–'}</td><td>${a?a.d:'–'}</td></tr>`}).join('')}
function all(){renderTable();drawCurve();renderFicha();renderPesos();renderCER();renderTamar();renderONs();renderPro()}

/* ---- pestañas de la sección (Bonos en dólares · ONs · Pesos · Plan Pro) ---- */
const tipoDe=t=>BONDS.some(b=>b.t===t)?'usd':ONS.some(b=>b.t===t)?'ons':(PESOS.some(q=>q.t===t)||CER.some(q=>q.t===t))?'pesos':'';
const ULT={usd:'GD30',ons:ONS[0].t,pesos:'S16F7'};
function irTab(k){if(!['usd','ons','pesos','pro'].includes(k))k='usd';TAB=k;
 R.querySelectorAll('[data-rft]').forEach(b=>b.classList.toggle('on',b.dataset.rft===k));
 R.querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==k);
 $('#ficha').hidden=k==='pro';$('#cuerpo').classList.toggle('con-ficha',k!=='pro');
 if(k!=='pro'&&tipoDe(sel)!==k){sel=ULT[k];all()}
 if(k==='usd')drawCurve();
 if(k==='pro')proRefresh();
 if(T.donde)T.donde();}
const elegir=t=>{sel=t;const k=tipoDe(t);if(k)ULT[k]=t;all()};
const irFicha=()=>{if(innerWidth<1280)$('#fTitle').scrollIntoView({behavior:'smooth',block:'start'})};
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-rft]');if(b)irTab(b.dataset.rft)});

/* ---- eventos ---- */
$('#tbl').addEventListener('click',e=>{if(e.target.tagName==='INPUT')return;const tr=e.target.closest('tr[data-t]');if(tr){elegir(tr.dataset.t);irFicha()}});
$('#pesos').addEventListener('click',e=>{if(e.target.tagName==='INPUT')return;const tr=e.target.closest('tr[data-pt]');if(tr){elegir(tr.dataset.pt);irFicha()}});
$('#onEmp').innerHTML='<option value="">Todas</option>'+[...new Set(ONS_DEF.map(o=>o.e))].map(e=>`<option>${esc(e)}</option>`).join('');
$('#onEmp').addEventListener('change',renderONs);
$('#ons').addEventListener('click',e=>{if(e.target.tagName==='INPUT')return;const tr=e.target.closest('tr[data-on]');if(tr){elegir(tr.dataset.on);irFicha()}});
$('#cer').addEventListener('click',e=>{if(e.target.tagName==='INPUT')return;const tr=e.target.closest('tr[data-ct]');if(tr){elegir(tr.dataset.ct);irFicha()}});
$('#infl').addEventListener('input',renderFicha);
svg.addEventListener('click',e=>{const t=e.target.dataset&&e.target.dataset.t;if(t){elegir(t);irFicha()}});
R.addEventListener('change',e=>{
 const el=e.target,v=parseNum(el.value);
 if(el.dataset.p){if(v>0)prices[el.dataset.p]=v;save();all()}
 else if(el.dataset.vf){if(v>0)vf[el.dataset.vf]=v;else delete vf[el.dataset.vf];save();renderPesos();renderFicha()}
 else if(el.dataset.pp){if(v>0)pp[el.dataset.pp]=v;else delete pp[el.dataset.pp];save();renderPesos();renderCER();renderFicha()}
});
$('#liq').addEventListener('change',all);$('#ley').addEventListener('change',all);$('#monto').addEventListener('input',()=>{VAL[curCur][modo()]=parseNum($('#monto').value)||0;renderFicha()});
$('#modo').addEventListener('change',()=>{syncInput();renderFicha()});$('#com').addEventListener('input',renderFicha);
$('#apply').addEventListener('click',()=>{
 let ok=0,bad=[];
 for(const line of $('#paste').value.split(/\n/)){
  const m=line.trim().match(/^([A-Za-z0-9]+)[\s;\t]+([\d.,]+)/);if(!m)continue;
  const t=m[1].toUpperCase(),v=parseNum(m[2]);
  if(!(v>0)){bad.push(t);continue}
  if(BONDS.some(b=>b.t===t)||ONS.some(b=>b.t===t)){prices[t]=v;ok++}else if(PESOS.some(p=>p.t===t)||CER.some(p=>p.t===t)){pp[t]=v;ok++}else bad.push(t);
 }
 save();all();$('#pasteMsg').textContent=`${ok} precios actualizados`+(bad.length?`. No reconocidos: ${bad.join(', ')}`:'');
});
$('#reset').addEventListener('click',()=>{prices={};save();all();$('#pasteMsg').textContent='Precios de soberanos vueltos a los publicados.'});

/* =====================================================================
   PLAN PRO (misma cuenta de la Terminal; la Pro de Renta Fija es aparte y la habilita Silvio)
   ===================================================================== */
const sb=window.TA_SB||null;let CARTERAS=null,EMPRESAS=null,ADMIN=false,ES_PRO=false,MAIL='',PRO_T=0;
const show=id=>{for(const k of ['proSin','proNo','proOk'])$('#'+k).hidden=k!==id};
const fDia=v=>String(v||'').slice(0,10).split('-').reverse().join('/');
const hoyAR=()=>new Date(Date.now()-3*36e5).toISOString().slice(0,10);
const precio=()=>`<b>${esc(PRECIO.mes)} por mes</b> o <b>${esc(PRECIO.anio)} por año</b> (${esc(PRECIO.nota)})`;
const pago=()=>`${esc(PRECIO.pago)} al alias <b style="user-select:all">${esc(PRECIO.alias)}</b>. Mandale el comprobante a Silvio por WhatsApp y te la activa`;
const contacto=()=>CONTACTO.url?`<a class="rf-b ghost" href="${esc(CONTACTO.url)}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none;margin-top:8px">${esc(CONTACTO.txt)}</a>`:`<p class="small" style="margin:10px 0 0">${esc(CONTACTO.txt)}.</p>`;
async function proRefresh(force){
 if(!sb){show('proSin');return}
 if(!force&&Date.now()-PRO_T<60e3&&!$('#proOk').hidden){renderPro();return}
 let ses=null;try{ses=(await sb.auth.getSession()).data.session}catch(e){}
 if(!ses){show('proSin');return}
 CAL_UID=ses.user.id;MAIL=ses.user.email||'';PRO_T=Date.now();
 const [p,s,a]=await Promise.all([sb.rpc('rf_es_pro'),sb.from('rf_suscriptores').select('activo,vence,plan').eq('user_id',CAL_UID).maybeSingle(),sb.rpc('rf_es_admin')]);
 ES_PRO=!!p.data;ADMIN=!!a.data;const su=s.data;
 if(ES_PRO){
  const {data:rows}=await sb.from('rf_contenido').select('id,datos');
  CARTERAS=(rows||[]).find(r=>r.id==='carteras')?.datos||null;EMPRESAS=(rows||[]).find(r=>r.id==='empresas')?.datos||null;
  $('#proWho').textContent=(su&&su.activo?(su.plan==='prueba'?'Prueba gratis del plan Pro':'Plan Pro activo')+` · ${MAIL}`+(su.vence?` · vence ${fDia(su.vence)}`:''):`Administrador de Renta Fija · ${MAIL}`);
  const prueba=!!(su&&su.activo&&su.plan==='prueba');$('#proPrecio').hidden=!prueba;
  if(prueba)$('#proPrecio').innerHTML=`Para seguir con el Pro cuando termine la prueba: ${precio()}, ${pago()} en el día.${contacto()}`;
  await calLoad(CAL_UID);alLoad();
  show('proOk');initCarteras();renderPro();renderAdmin();
 }else{
  const venc=su&&(!su.activo||(su.vence&&su.vence<hoyAR()));
  $('#proAcc').innerHTML=venc?`<h3>${su.plan==='prueba'?'Tu prueba gratis terminó':'Tu suscripción venció'}</h3><p class="small mute">${su.vence?`Venció el ${fDia(su.vence)}. `:''}Para seguir usando el plan Pro de Renta Fija, renovalo con Silvio: usa tu misma cuenta de la Terminal (${esc(MAIL)}).</p><p class="rf-precio">${precio()}, ${pago()}.</p>${contacto()}`
   :`<h3>Probalo 7 días gratis</h3><p class="small mute">Es aparte de la Terminal Pro: lo habilita Silvio y usás tu misma cuenta (${esc(MAIL)}). La prueba no pide pago ni tarjeta.</p><p class="rf-precio">Después: ${precio()}, ${pago()}.</p><button type="button" class="rf-b" id="rf-proPrueba">Empezar la prueba gratis</button><div class="msg" id="rf-proMsg"></div>${contacto()}`;
  show('proNo');
 }
}
R.addEventListener('click',async e=>{if(!e.target.closest('#rf-proPrueba'))return;const m=$('#proMsg');m.textContent='Activando…';
 const {error}=await sb.rpc('rf_prueba');if(error){m.textContent='No se pudo activar: '+error.message;return}await proRefresh(true)});
$('#proChips').addEventListener('click',e=>{const b=e.target.closest('[data-pc]');if(!b)return;R.querySelectorAll('[data-pc]').forEach(x=>x.classList.toggle('on',x===b));R.querySelectorAll('[data-pb]').forEach(x=>x.hidden=x.dataset.pb!==b.dataset.pc);if(b.dataset.pc==='al'&&window.TA_avisos)TA_avisos.pintar()});

/* datos de cada activo para carteras y liquidez */
function infoActivo(t){const s=liq();
 const b=BONDS.find(x=>x.t===t)||ONS.find(x=>x.t===t);
 if(b){const P=priceOf(t),a=analyze(b,P,s);return{tipo:b.on?'ON USD':'Soberano USD',mon:'USD',P,r:a?a.y:null,rTxt:a?pct(a.y)+' TIR USD':'–',next:a?a.next.d:null,v:MAT[b.k]}}
 const q=PESOS.find(x=>x.t===t);
 if(q){const F=vf[t]??q.f,P=pp[t]??q.p,d=Math.round((q.v-s)/864e5);const r=F>0&&P>0&&d>0?Math.pow(F/P,365/d)-1:null;return{tipo:q.tipo==='TAMAR'?'TAMAR':'Tasa fija',mon:'ARS',P,r,rTxt:r!=null?pct(r)+' TIREA':'–',next:q.v,v:q.v,F}}
 const c=CER.find(x=>x.t===t);
 if(c){const a=cerCalc(c,s);return{tipo:'CER',mon:'ARS',P:a?a.P:null,r:a?a.r:null,rTxt:a?pct(a.r)+' real':'–',next:c.v,v:c.v,cer:c}}
 const x=EXTRA[t];if(x){const v=pD(x.v),P=pp[t]??x.P??null,d=Math.round((v-s)/864e5);let rTxt=x.rTxt;
  if(P&&A3500&&d>0){const pu=P/A3500;if(pu>50&&pu<160){const r=Math.pow(100/pu,365/d)-1;rTxt=(t==='TMVE8'?'pata dólar: ':'')+'dólar oficial '+(r>=0?'+ ':'− ')+pct(Math.abs(r))+' anual'}}
  return{tipo:x.tipo,mon:'ARS',P,r:null,rTxt,next:v,v}}
 return{tipo:TIPO_EXTRA[t]||'–',mon:'ARS',P:null,r:null,rTxt:'dato en carga',next:null,v:null}}
function initCarteras(){if(!CARTERAS||!Array.isArray(CARTERAS.perfiles))return;const sel=$('#carPerfil');if(!sel.options.length)sel.innerHTML=CARTERAS.perfiles.map((p,i)=>`<option value="${i}">${esc(p.perfil)}</option>`).join('');
 $('#carAct').textContent=`Actualizada el ${String(CARTERAS.actualizado||'').split('-').reverse().join('/')}`+(CARTERAS.perfiles[+sel.value||0]?.horizonte?` · horizonte ${CARTERAS.perfiles[+sel.value||0].horizonte}`:'');}
function renderCarteras(){if(!CARTERAS||!Array.isArray(CARTERAS.perfiles)||!CARTERAS.perfiles.length){$('#carTbl tbody').innerHTML='<tr><td colspan="8" style="font-family:var(--sans)">Todavía no hay carteras cargadas.</td></tr>';$('#carComp').innerHTML='';return}
 const p=CARTERAS.perfiles[+$('#carPerfil').value||0]||CARTERAS.perfiles[0],m=Math.max(0,+$('#carMonto').value||0),grp={};
 $('#carTbl tbody').innerHTML=(p.items||[]).map(it=>{const i=infoActivo(it.t);grp[i.tipo]=(grp[i.tipo]||0)+it.pct;
  return `<tr><td class="tk">${esc(it.t)}</td><td style="font-family:var(--sans)">${esc(i.tipo)}</td><td>${n2(it.pct,0)}%</td><td>${n2(m*it.pct/100,0)}</td><td>${i.P?n2(i.P,2):'–'}</td><td class="pos">${esc(i.rTxt)}</td><td>${i.next?fmtD(i.next):'–'}</td><td>${i.v?fmtD(i.v):'–'}</td></tr>`}).join('');
 $('#carComp').innerHTML=Object.entries(grp).map(([k,v])=>`<span style="width:${v}%;background:${COMP_COL[k]||'#cfe3f5'}">${esc(k)} ${n2(v,0)}%</span>`).join('');
 initCarteras();}
function renderLiquidez(){const s=liq(),mon=$('#lqMon').value,M=Math.max(0,+$('#lqMonto').value||0),f=$('#lqFecha').value;
 $('#lqInflBox').hidden=mon!=='ARS';if(!f){$('#lqTbl tbody').innerHTML='<tr><td colspan="7">Elegí la fecha en que necesitás la plata.</td></tr>';return}
 const lim=new Date(f+'T00:00:00Z'),pi=(parseNum($('#lqInfl').value)||0)/100,k=comK(),out=[];
 const cands=mon==='ARS'?[...PESOS.map(q=>q.t),...CER.map(c=>c.t)]:[...BONDS.map(b=>b.t),...ONS.map(b=>b.t)];
 for(const t of [...new Set(cands)]){const i=infoActivo(t);if(!i.v||i.r==null||i.v>lim||i.v<=s)continue;
  const d=Math.round((i.v-s)/864e5);let rA=i.r,tipo=i.tipo;
  if(i.cer)rA=(1+i.r)*Math.pow(1+pi,12)-1;
  const cobro=M/(1+k)*Math.pow(1+rA,d/365);
  out.push({t,tipo,v:i.v,d,rA,cobro,libre:Math.round((lim-i.v)/864e5)})}
 out.sort((a,b)=>b.cobro-a.cobro);
 $('#lqTbl tbody').innerHTML=out.length?out.slice(0,12).map(o=>`<tr><td class="tk">${esc(o.t)}</td><td style="font-family:var(--sans)">${esc(o.tipo)}</td><td>${fmtD(o.v)}</td><td>${o.d}</td><td class="pos">${pct(o.rA)}${o.tipo==='CER'?' (est.)':''}</td><td>${mon==='USD'?'USD ':'$ '}${n2(o.cobro,0)}</td><td>${o.libre} días</td></tr>`).join(''):'<tr><td colspan="7" style="font-family:var(--sans)">No hay instrumentos que venzan antes de esa fecha. Probá con una fecha más lejana.</td></tr>';}
function renderEmpresas(){const box=$('#empBox');if(!EMPRESAS||!EMPRESAS.empresas||!EMPRESAS.empresas.length){box.innerHTML='<p class="small mute">Todavía no hay fichas cargadas.</p>';return}
 const sel=$('#empSel');if(!sel.options.length)sel.innerHTML=EMPRESAS.empresas.map((e,i)=>`<option value="${i}">${esc(e.nombre)}</option>`).join('');
 $('#empAct').textContent=EMPRESAS.actualizado?`Actualizado el ${String(EMPRESAS.actualizado).split('-').reverse().join('/')}`:'';
 const e=EMPRESAS.empresas[+sel.value||0],sm=SEM[e.semaforo]||['a','Sin semáforo'];
 const ons=ONS.filter(b=>b.on.e===e.clave).map(b=>`<span class="tk">${esc(b.t)}</span>`).join(' · ');
 box.innerHTML=`<div class="empHead"><span class="pill ${sm[0]}">${sm[1]}</span> <span class="small">Calificación: <b>${esc(e.calif||'–')}</b>${e.calif_int?` · internacional ${esc(e.calif_int)}`:''}</span></div>
 <p style="margin:10px 0">${esc(e.resumen||'')}</p>
 <div class="scroll"><table><thead><tr><th colspan="2">Último balance: ${esc(e.periodo||'–')}</th></tr></thead><tbody>${(e.metricas||[]).map(m=>`<tr><td style="font-family:var(--sans)">${esc(m[0])}</td><td><b>${esc(m[1])}</b></td></tr>`).join('')}</tbody></table></div>
 ${e.vigilar?`<p class="small" style="margin-top:8px"><b>A mirar:</b> ${esc(e.vigilar)}</p>`:''}
 <p class="small mute" style="margin-top:6px">Próximo balance: ${esc(e.proximo||'–')}${ons?` · Sus ONs en la plataforma: ${ons}`:''}${e.fuente?` · Fuente: ${esc(e.fuente)}`:''}</p>`;}

let SOBARS={},ONSARS={},CANJE={};
function renderCanje(){const dir=$('#cjDir').value,M=Math.max(0,+String($('#cjMonto').value).replace(/\./g,'').replace(',','.')||0);
 const liqL=m=>m>=1e6?['Alta','pos']:m>=1e5?['Media','']:['Baja','neg'];
 const rows=Object.entries(CANJE).map(([t,o])=>{const C=o.c,Dd=o.d;if(!C||!Dd||!(C.p>0&&Dd.p>0))return null;
  // cable→MEP: compro en C (pago la punta vendedora) y vendo en D (cobro la punta compradora); MEP→cable al revés
  const pu=dir==='cd'?(C.v&&Dd.c?[C.v,Dd.c]:null):(Dd.v&&C.c?[Dd.v,C.c]:null);
  const [pc,pv]=pu||(dir==='cd'?[C.p,Dd.p]:[Dd.p,C.p]);const k=pv/pc;
  const m=Math.min(C.m||0,Dd.m||0);return{t,pc,pv,k,pu:!!pu,mc:C.m||0,md:Dd.m||0,l:liqL(m)}}).filter(Boolean).sort((a,b)=>b.k-a.k);
 const de=dir==='cd'?'C':'D',a_=dir==='cd'?'D':'C';
 $('#arbCj thead th:nth-child(2)').textContent=`Comprás (${de})`;$('#arbCj thead th:nth-child(3)').textContent=`Vendés (${a_})`;
 const iAl=rows.findIndex(r=>r.l[0]==='Alta');
 $('#arbCj tbody').innerHTML=rows.length?rows.map((r,i)=>`<tr><td class="tk">${r.t}${i===0?' <span class="small pos">mejor precio</span>':''}${i===iAl&&i!==0?' <span class="small pos">mejor con liquidez alta</span>':''}</td><td>US$ ${n2(r.pc,2)}</td><td>US$ ${n2(r.pv,2)}</td><td class="${r.k>=1?'pos':'neg'}">${r.k>=1?'+':'−'}${pct(Math.abs(r.k-1))}</td><td><b>US$ ${n2(M*r.k,0)}</b> ${a_}</td><td class="small">${n2(r.mc,0)} / ${n2(r.md,0)}</td><td class="${r.l[1]}">${r.l[0]}</td></tr>`).join(''):'<tr><td colspan="7" style="font-family:var(--sans)">Los precios de los bonos en C se cargan con la próxima actualización automática, en horario de mercado.</td></tr>';
 const sinP=rows.some(r=>!r.pu);
 $('#cjNota').textContent=rows.length?`Por cada US$ ${n2(M,0)} ${de} que tenés. ${sinP?'Cuando no hay puntas de compra y venta se usa el último precio. ':'Calculado con las puntas de compra y venta (lo que pagarías y cobrarías ahora). '}No incluye comisiones. Operá las dos puntas en el mismo plazo de liquidación.`:'';}
function renderArb(){const s=liq(),sg=v=>(v>=0?'+':'−')+pct(Math.abs(v));
 const A=t=>{const b=BONDS.find(x=>x.t===t);return b?analyze(b,priceOf(t),s):null};
 const ley=[['AL29','GD29'],['AL30','GD30'],['AL35','GD35'],['AE38','GD38'],['AL41','GD41']].map(([l,n])=>{const a=A(l),b=A(n);return a&&b?{l,n,a,b,d:a.y-b.y}:null}).filter(Boolean);
 const dMax=Math.max(...ley.map(o=>o.d)),dMin=Math.min(...ley.map(o=>o.d));
 $('#arbLey tbody').innerHTML=ley.map(o=>{const lec=o.d<.003?'Casi no hay premio: conviene ley NY, más protegida por lo mismo':o.d===dMax?'El mayor premio: el mejor par para pasarse de ley NY a ley argentina':o.d===dMin?'El menor premio: el mejor par para pasarse de ley argentina a ley NY':'';
  return `<tr><td class="tk">${o.l} / ${o.n}</td><td>${pct(o.a.y)}</td><td>${pct(o.b.y)}</td><td class="${o.d>0?'pos':'neg'}">${sg(o.d)}</td><td class="small">${lec}</td></tr>`}).join('');
 const mep=BONDS.map(b=>{const pa=SOBARS[b.t],pu=priceOf(b.t);return pa>0&&pu>0?{t:b.t,pa,pu,m:pa/pu}:null}).filter(Boolean).sort((x,y)=>x.m-y.m);
 $('#arbMep tbody').innerHTML=mep.length?mep.map((o,i)=>`<tr><td class="tk">${o.t}</td><td>$ ${n2(o.pa,2)}</td><td>US$ ${n2(o.pu,2)}</td><td><b>$ ${n2(o.m,2)}</b></td><td class="small ${i===0?'pos':i===mep.length-1?'neg':''}">${i===0?'el más barato para comprar dólares':i===mep.length-1?'el más caro: conviene para vender dólares':''}</td></tr>`).join(''):'<tr><td colspan="5" style="font-family:var(--sans)">Los precios en pesos de los bonos se cargan con la próxima actualización automática.</td></tr>';
 renderCanje();
 const on=ONS.map(b=>{const P=priceOf(b.t),a=analyze(b,P,s);return a&&a.y>0&&a.y<.3?{t:b.t,e:b.on.e,y:a.y,md:a.md,lam:b.on.lam}:null}).filter(Boolean),out=[];
 for(const x of on){let best=null;for(const z of on){if(z.e!==x.e||z.t===x.t)continue;if(z.md<=x.md+.25&&z.y>=x.y+.0075&&(!best||z.y>best.y))best=z}if(best)out.push({x,z:best,g:best.y-x.y})}
 out.sort((a,b)=>b.g-a.g);
 $('#arbOn tbody').innerHTML=out.length?out.slice(0,12).map(o=>`<tr><td><span class="tk">${o.x.t}</span> <span class="small mute">${esc(o.x.e)}</span></td><td class="tk">${o.z.t}</td><td>${n2(o.x.md)} → ${n2(o.z.md)}</td><td>${pct(o.x.y)} → ${pct(o.z.y)}</td><td class="pos">+${pct(o.g)}</td><td>${o.z.lam?n2(o.z.lam,0):'<span class="mute">a confirmar</span>'}</td></tr>`).join(''):'<tr><td colspan="6" style="font-family:var(--sans)">Hoy no hay diferencias grandes entre ONs de la misma empresa.</td></tr>';}
function renderRP(){const s=liq(),dl=+$('#rpDelta').value,M=Math.max(0,+$('#rpMonto').value||0);
 $('#rpTxt').textContent=dl===0?'sin cambios':(dl<0?'baja ':'sube ')+Math.abs(dl)+' puntos';
 const list=[...BONDS,...($('#rpOns').checked?ONS:[])];
 const rows=list.map(b=>{const P=priceOf(b.t),a=analyze(b,P,s);if(!a)return null;const y2=a.y+dl/1e4,P2=pvAt(a,y2,s);return{t:b.t,on:!!b.on,md:a.md,y:a.y,y2,P,P2,v:P2/P-1}}).filter(Boolean).sort((a,b)=>a.md-b.md);
 $('#rpTbl tbody').innerHTML=rows.map(r=>`<tr><td class="tk">${r.t}${r.on?' <span class="small mute">ON</span>':''}</td><td>${n2(r.md)}</td><td>${pct(r.y)}</td><td>${pct(r.y2)}</td><td>${n2(r.P)}</td><td>${n2(r.P2)}</td><td class="${r.v>=0?'pos':'neg'}">${r.v>=0?'+':'−'}${pct(Math.abs(r.v))}</td><td class="${r.v>=0?'pos':'neg'}">${r.v>=0?'+':'−'}US$ ${n2(Math.abs(M*r.v),0)}</td></tr>`).join('');}

function renderExpect(){const s=liq(),M=Math.max(0,+$('#exMonto').value||0),im=(+$('#exInf').value||0)/100,dm=(+$('#exDev').value||0)/100;
 const fmt$=v=>'$ '+n2(v,0),fd=d=>d.toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'});
 const fijas=PESOS.filter(q=>q.tipo!=='TAMAR').map(q=>({t:q.t,i:infoActivo(q.t)})).filter(o=>o.i.r!=null&&o.i.v>s);
 const near=v=>{let b=null;for(const f of fijas){const g=Math.abs(f.i.v-v)/864e5;if(g<=45&&(!b||g<b.g))b={...f,g}}return b};
 const win=(a,b,na,nb)=>a>=b?`<b class="pos">${na}</b>`:`<b class="pos">${nb}</b>`;
 const rows=CER.filter(c=>!c.pagos).map(c=>({t:c.t,i:infoActivo(c.t)})).filter(o=>o.i.r!=null&&o.i.v>s).map(o=>{const f=near(o.i.v);if(!f)return'';
  const d=(o.i.v-s)/864e5,t=d/365,mo=d/30.4167,pa=(1+f.i.r)/(1+o.i.r)-1,pm=Math.pow(1+pa,1/12)-1;
  const vf=M*Math.pow(1+f.i.r,t),vc=M*Math.pow(1+o.i.r,t)*Math.pow(1+im,mo);
  return `<tr><td>${fd(o.i.v)}</td><td><span class="tk">${f.t}</span> ${pct(f.i.r)}</td><td><span class="tk">${o.t}</span> ${o.i.r>=0?'+':'−'}${pct(Math.abs(o.i.r))} real</td><td><b>${pct(pm)} mensual</b> <span class="small mute">(${pct(pa)} anual)</span></td><td>${fmt$(vf)}</td><td>${fmt$(vc)}</td><td>${win(vf,vc,'Tasa fija','CER')}<div class="small mute">CER gana si la inflación supera ${pct(pm)} mensual</div></td></tr>`}).join('');
 const ceres=CER.filter(c=>!c.pagos).map(c=>({t:c.t,i:infoActivo(c.t)})).filter(o=>o.i.r!=null&&o.i.v>s);
 $('#exTam tbody').innerHTML=TAMARS.map(q=>{const a=tamCalc(q,s);if(!a)return'';let c=null;for(const o of ceres){const g=Math.abs(o.i.v-q.v)/864e5;if(g<=60&&(!c||g<c.g))c={...o,g}}if(!c)return'';
  const t=a.d/365,mo=a.d/30.4167,pa=(1+a.r)/(1+c.i.r)-1,pm=Math.pow(1+pa,1/12)-1,vt=M*Math.pow(1+a.r,t),vc=M*Math.pow(1+c.i.r,t)*Math.pow(1+im,mo),dual=q.tipo!=='TAMAR';
  return `<tr><td>${fd(q.v)}</td><td><span class="tk">${q.t}</span> ${pct(a.r)}${dual?' <span class="small mute">dual</span>':''}</td><td><span class="tk">${c.t}</span> ${c.i.r>=0?'+':'−'}${pct(Math.abs(c.i.r))} real</td><td><b>${pct(pm)} mensual</b> <span class="small mute">(${pct(pa)} anual)</span></td><td>${fmt$(vt)}</td><td>${fmt$(vc)}</td><td>${dual?`<b class="pos">Dual</b><div class="small mute">${vc>vt?'con esa inflación paga CER':'paga TAMAR; si la inflación supera '+pct(pm)+' mensual, pasa a pagar CER'}</div>`:win(vt,vc,'TAMAR','CER')+`<div class="small mute">CER gana si la inflación supera ${pct(pm)} mensual</div>`}</td></tr>`}).join('')||'<tr><td colspan="7">No hay pares con vencimientos parecidos.</td></tr>';
 $('#exCer tbody').innerHTML=rows||'<tr><td colspan="7">No hay pares con vencimientos parecidos.</td></tr>';
 const dl=[];const x=infoActivo('D31M7');if(x&&x.P&&A3500){const v=x.v,f=near(v),d=(v-s)/864e5,pu=x.P/A3500;if(f&&d>0&&pu>50&&pu<160){
  const rd=Math.pow(100/pu,365/d)-1,t=d/365,mo=d/30.4167,da=(1+f.i.r)/(1+rd)-1,dme=Math.pow(1+da,1/12)-1,dol=A3500*Math.pow(1+da,t);
  const vf=M*Math.pow(1+f.i.r,t),vd=M*Math.pow(1+rd,t)*Math.pow(1+dm,mo);
  dl.push(`<tr><td>${fd(v)}</td><td><span class="tk">${f.t}</span> ${pct(f.i.r)}</td><td><span class="tk">D31M7</span> dólar ${rd>=0?'+':'−'} ${pct(Math.abs(rd))}</td><td><b>$ ${n2(dol,0)}</b> <span class="small mute">(hoy $ ${n2(A3500,0)}; ${pct(dme)} mensual)</span></td><td>${fmt$(vf)}</td><td>${fmt$(vd)}</td><td>${win(vf,vd,'Tasa fija','Dólar linked')}<div class="small mute">el dólar linked gana si el dólar sube más de ${pct(dme)} mensual</div></td></tr>`)}}
 $('#exDl tbody').innerHTML=dl.join('')||'<tr><td colspan="7">Se calcula cuando se carguen el precio del D31M7 y el dólar oficial A3500 (próxima actualización automática).</td></tr>';}

/* ---- mi cartera (se guarda en la cuenta de la Terminal) ---- */
let CAL=[];try{CAL=JSON.parse(localStorage.getItem('ta-rf-cal')||'[]')}catch(e){CAL=[]}
let CAL_UID=null;
const calSave=async()=>{try{localStorage.setItem('ta-rf-cal',JSON.stringify(CAL))}catch(e){}
 if(sb&&CAL_UID){$('#calSync').textContent='Guardando…';const {error}=await sb.from('rf_cartera').upsert({user_id:CAL_UID,items:CAL,actualizado:new Date().toISOString()});$('#calSync').textContent=error?'No se pudo guardar en tu cuenta (quedó en este navegador).':'Guardada en tu cuenta ✓'}};
async function calLoad(uid){CAL_UID=uid;if(!sb)return;const {data,error}=await sb.from('rf_cartera').select('items').eq('user_id',uid).maybeSingle();
 if(error){$('#calSync').textContent='No se pudo leer tu cartera guardada.';return}
 if(data&&Array.isArray(data.items)){CAL=data.items;$('#calSync').textContent='Guardada en tu cuenta ✓'}else if(CAL.length){await calSave()}}
function calFlujos(t,N,s){const out=[];const b=BONDS.find(x=>x.t===t)||ONS.find(x=>x.t===t);
 if(b){for(const f of b.fl)if(f.d>s&&f.tot>0)out.push({d:f.d,usd:f.tot*N/100,ars:0});const a=analyze(b,priceOf(t),s);return{out,val:N/100*priceOf(t),ph:priceOf(t),mon:'USD',r:a?a.y:null,md:a?a.md:null,rt:'TIR'}}
 const q=PESOS.find(x=>x.t===t&&x.tipo!=='TAMAR');if(q){const F=vf[t]??q.f,P=pp[t]??q.p;if(q.v>s&&F>0)out.push({d:q.v,usd:0,ars:F*N/100});const ia=infoActivo(t);return{out,val:P?N/100*P:null,ph:P,mon:'ARS',r:ia.r,rt:'TIREA'}}
 const tq=TAMARS.find(x=>x.t===t);if(tq){const a=tamCalc(tq,s),P=pp[t]??tq.p;if(a&&tq.v>s)out.push({d:tq.v,usd:0,ars:a.F*N/100});return{out,val:P?N/100*P:null,ph:P,mon:'ARS',r:a?a.r:null,rt:'TIREA (est.)'}}
 const c=CER.find(x=>x.t===t&&!x.pagos);if(c){const P=pp[t]??c.p,im=(+$('#exInf').value||0)/100,cr=cerRef(s).v,mo=Math.max(0,(c.v-s)/864e5/30.4167);
  if(c.v>s)out.push({d:c.v,usd:0,ars:N*cr/c.b*Math.pow(1+im,mo)});const ia=infoActivo(t);return{out,val:P?N/100*P:null,ph:P,mon:'ARS',r:ia.r,rt:'real'}}
 return{out,val:null,mon:'–'}}
function renderCal(){const s=liq(),sel=$('#calT');
 if(!sel.options.length){const og=(l,arr)=>`<optgroup label="${l}">${arr.map(t=>`<option>${t}</option>`).join('')}</optgroup>`;
  sel.innerHTML=og('Bonos soberanos (USD)',BONDS.map(b=>b.t))+og('ONs (USD)',ONS.map(b=>b.t))+og('Lecaps y Boncaps ($)',PESOS.filter(q=>q.tipo!=='TAMAR').map(q=>q.t))+og('Bonos CER ($)',CER.filter(c=>!c.pagos).map(c=>c.t))+og('TAMAR y duales ($)',TAMARS.map(q=>q.t));}
 const meses={};let vu=0,va=0,cu=0,ca=0,vuc=0,vac=0,ru=0,du=0,wu=0;
 $('#calList tbody').innerHTML=CAL.map((r,i)=>{const f=calFlujos(r.t,r.n,s),pre=f.mon==='USD'?'US$ ':'$ ',cost=r.pc>0?r.n/100*r.pc:null,res=cost!=null&&f.val!=null?f.val-cost:null;
  if(f.mon==='USD'){vu+=f.val||0;if(cost!=null&&f.val!=null){cu+=cost;vuc+=f.val}if(f.r!=null&&f.val){wu+=f.val;ru+=f.r*f.val;du+=(f.md||0)*f.val}}else{va+=f.val||0;if(cost!=null&&f.val!=null){ca+=cost;vac+=f.val}}
  for(const x of f.out){const k=x.d.toISOString().slice(0,7);const m=meses[k]||(meses[k]={usd:0,ars:0,de:{}});m.usd+=x.usd;m.ars+=x.ars;m.de[r.t]=1}
  return `<tr><td class="tk">${esc(r.t)}</td><td>${n2(r.n,0)}</td><td>${r.pc>0?n2(r.pc,2):'–'}</td><td>${f.ph?n2(f.ph,2):'–'}</td><td>${f.val==null?'–':pre+n2(f.val,0)}</td><td class="${res==null?'':res>=0?'pos':'neg'}">${res==null?'–':(res>=0?'+':'−')+pre+n2(Math.abs(res),0)+` (${res>=0?'+':'−'}${pct(Math.abs(res/cost),1)})`}</td><td>${f.r!=null?pct(f.r)+' '+f.rt:'–'}</td><td><button type="button" class="rf-b ghost chico" data-cal="${i}">Quitar</button></td></tr>`}).join('')||'<tr><td colspan="8" style="font-family:var(--sans)">Todavía no cargaste ningún papel.</td></tr>';
 const ks=Object.keys(meses).sort(),hoy=s.toISOString().slice(0,7),lim=new Date(Date.UTC(s.getUTCFullYear()+1,s.getUTCMonth(),1)).toISOString().slice(0,7);
 let u12=0;for(const k of ks)if(k<lim)u12+=meses[k].usd;
 const card=(l,v)=>`<div class="card"><div class="small mute">${l}</div><b>${v}</b></div>`,sg=(v,p)=>(v>=0?'+':'−')+p+n2(Math.abs(v),0);
 $('#calKpi').innerHTML=CAL.length?card('Valor hoy',`US$ ${n2(vu,0)}${va?` + $ ${n2(va,0)}`:''}`)+(cu||ca?card('Resultado (sobre lo que cargaste precio)',[cu?`<span class="${vuc-cu>=0?'pos':'neg'}">${sg(vuc-cu,'US$ ')} (${pct((vuc-cu)/cu,1)})</span>`:'',ca?`<span class="${vac-ca>=0?'pos':'neg'}">${sg(vac-ca,'$ ')} (${pct((vac-ca)/ca,1)})</span>`:''].filter(Boolean).join(' · ')):'')+(wu?card('TIR promedio en dólares',pct(ru/wu))+card('Duración promedio (dólares)',n2(du/wu)+' años'):'')+card('Cobros en dólares, próximos 12 meses',`US$ ${n2(u12,0)}`)+card('Promedio por mes',`US$ ${n2(u12/12,0)}`):'';
 const mx=Math.max(1,...ks.map(k=>meses[k].usd)),nm=k=>{const [y,m]=k.split('-');return ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][+m-1]+'-'+y.slice(2)};
 const lista=[];if(CAL.length){for(let i=0;i<24;i++){const k=new Date(Date.UTC(s.getUTCFullYear(),s.getUTCMonth()+i,1)).toISOString().slice(0,7);lista.push(k)}for(const k of ks)if(!lista.includes(k)&&k>=hoy)lista.push(k)}
 $('#calMes tbody').innerHTML=lista.sort().slice(0,48).map(k=>{const m=meses[k]||{usd:0,ars:0,de:{}};if(!m.usd&&!m.ars)return `<tr><td>${nm(k)}</td><td class="mute">sin cobros</td><td>–</td><td></td></tr>`;return `<tr><td>${nm(k)}</td><td>${m.usd?`<span style="display:inline-block;height:10px;border-radius:3px;background:var(--sube);width:${Math.round(m.usd/mx*120)}px;margin-right:6px"></span>US$ ${n2(m.usd,0)}`:'–'}</td><td>${m.ars?'$ '+n2(m.ars,0):'–'}</td><td class="small">${Object.keys(m.de).join(' · ')}</td></tr>`}).join('')||'';}
$('#calAdd').addEventListener('click',()=>{const t=$('#calT').value,n=+$('#calN').value,pc=+String($('#calPC').value).replace(',','.')||0;if(!t||!(n>0))return;const r=CAL.find(x=>x.t===t);
 if(r){if(pc>0||r.pc>0){const a=r.pc>0?r.pc:pc,b=pc>0?pc:r.pc;r.pc=(r.n*a+n*b)/(r.n+n)}r.n+=n}else CAL.push(pc>0?{t,n,pc}:{t,n});$('#calPC').value='';calSave();renderCal()});
$('#calList').addEventListener('click',e=>{const i=e.target.dataset.cal;if(i==null)return;CAL.splice(+i,1);calSave();renderCal()});

/* ---- alertas: avisan al celular (avisos de la Terminal) y por mail ---- */
let ALERTAS=[];
function alInfo(t){const s=liq();
 const b=BONDS.find(x=>x.t===t)||ONS.find(x=>x.t===t);
 if(b){const P=priceOf(t),a=analyze(b,P,s);return{grupo:b.on?'ons':'usd',P,r:a?a.y:null,pTir:y=>a?pvAt(a,y,s):null,mon:'US$ '}}
 const tq=TAMARS.find(x=>x.t===t);if(tq){const a=tamCalc(tq,s);return{grupo:'ars',P:a?a.P:null,r:a?a.r:null,pTir:y=>a?a.P*Math.pow((1+a.r)/(1+y),a.d/365):null,mon:'$ '}}
 const i=infoActivo(t);const c=CER.find(x=>x.t===t);const zero=!(c&&c.pagos)&&i.r!=null&&i.P&&i.v;
 const d=i.v?Math.round((i.v-s)/864e5):0;
 return{grupo:'ars',P:i.P,r:zero?i.r:null,pTir:y=>zero&&d>0?i.P*Math.pow((1+i.r)/(1+y),d/365):null,mon:'$ '}}
function alHint(){const t=$('#alT').value;if(!t)return;const a=alInfo(t),tir=$('#alTipo').value.startsWith('tir');
 $('#alHint').textContent=a.P?`${t} hoy: precio ${a.mon}${n2(a.P,2)}`+(a.r!=null?` · TIR ${pct(a.r)}`:'')+(tir&&a.r==null?' · para este papel solo se pueden crear alertas por precio':''):'Sin precio para este papel todavía.';}
async function alLoad(){if(!sb||!CAL_UID)return;const {data,error}=await sb.from('rf_alertas').select('*').order('creada',{ascending:false});if(!error)ALERTAS=data||[];renderAlertas()}
function renderAlertas(){const sel=$('#alT');
 if(!sel.options.length){const og=(l,arr)=>`<optgroup label="${l}">${arr.map(t=>`<option>${t}</option>`).join('')}</optgroup>`;
  sel.innerHTML=og('Bonos soberanos (USD)',BONDS.map(b=>b.t))+og('ONs (USD)',ONS.map(b=>b.t))+og('Letras y bonos en pesos',[...new Set([...PESOS.map(q=>q.t),...CER.map(c=>c.t),...TAMARS.map(q=>q.t),...Object.keys(EXTRA)])]);alHint()}
 if(window.TA_avisos&&!$('#alAv').innerHTML){$('#alAv').innerHTML=TA_avisos.botonG();TA_avisos.pintar()}
 const fd=x=>new Date(x).toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit'});
 $('#alTbl tbody').innerHTML=ALERTAS.map(a=>`<tr><td style="font-family:var(--sans)">${esc(a.descripcion)}</td><td class="${a.activa?'pos':'mute'}">${a.activa?'Activa':'Cumplida'+(a.cumplida_en?' el '+fd(a.cumplida_en):'')+(a.precio_cumplida?` (precio ${n2(+a.precio_cumplida,2)})`:'')}</td><td>${a.activa?'':`<button type="button" class="rf-b ghost chico" data-alon="${a.id}">Reactivar</button> `}<button type="button" class="rf-b ghost chico" data-aldel="${a.id}">Borrar</button></td></tr>`).join('')||'<tr><td colspan="3" style="font-family:var(--sans)">Todavía no creaste alertas.</td></tr>';}
$('#alT').addEventListener('input',alHint);$('#alTipo').addEventListener('input',alHint);
$('#alAdd').addEventListener('click',async()=>{const t=$('#alT').value,tipo=$('#alTipo').value,v=+String($('#alVal').value).replace(',','.');
 if(!sb||!CAL_UID){$('#alHint').textContent='Entrá con tu cuenta para crear alertas.';return}
 if(!(v>0)){$('#alHint').textContent='Poné un valor.';return}
 if(ALERTAS.filter(a=>a.activa).length>=20){$('#alHint').textContent='Podés tener hasta 20 alertas activas.';return}
 const a=alInfo(t);let umbral,dir,desc;
 if(tipo.startsWith('tir')){if(a.r==null){$('#alHint').textContent='Para este papel solo se pueden crear alertas por precio.';return}
  umbral=a.pTir(v/100);dir=tipo==='tir_mayor'?'menor':'mayor';desc=`TIR de ${t} ${tipo==='tir_mayor'?'por encima de':'por debajo de'} ${pct(v/100)}`}
 else{umbral=v;dir=tipo==='precio_menor'?'menor':'mayor';desc=`Precio de ${t} ${dir==='menor'?'por debajo de':'por encima de'} ${a.mon}${n2(v,2)}`}
 if(!(umbral>0)){$('#alHint').textContent='No se pudo calcular el precio equivalente.';return}
 const {error}=await sb.from('rf_alertas').insert({ticker:t,grupo:a.grupo,direccion:dir,precio_umbral:+umbral.toFixed(4),descripcion:desc});
 const ya=a.P&&((dir==='menor'&&a.P<=umbral)||(dir==='mayor'&&a.P>=umbral));$('#alHint').textContent=error?'No se pudo crear la alerta: '+error.message:`Alerta creada: ${desc}.`+(ya?' Ojo: con el precio de hoy ya se cumple, así que te va a llegar el aviso en la próxima actualización.':'');$('#alVal').value='';alLoad()});
$('#alTbl').addEventListener('click',async e=>{const on=e.target.dataset.alon,del=e.target.dataset.aldel;if(!sb)return;
 if(on)await sb.from('rf_alertas').update({activa:true,cumplida_en:null,precio_cumplida:null}).eq('id',on);
 if(del)await sb.from('rf_alertas').delete().eq('id',del);if(on||del)alLoad()});

/* ---- calculadora precio ↔ TIR ---- */
const kcB=t=>BONDS.find(x=>x.t===t)||ONS.find(x=>x.t===t);let kcTocado=false;
function kcInit(){const sel=$('#kcT');if(sel.options.length)return;const og=(l,a)=>a.length?`<optgroup label="${l}">${a.map(t=>`<option>${t}</option>`).join('')}</optgroup>`:'';
 sel.innerHTML=og('Bonos soberanos',BONDS.map(b=>b.t))+og('Obligaciones negociables',ONS.map(b=>b.t));if(BONDS.some(b=>b.t==='GD30'))sel.value='GD30';kcReset()}
function kcReset(){const t=$('#kcT').value;if(!t)return;const b=kcB(t),s=liq(),P=priceOf(t),a=analyze(b,P,s),m=$('#kcModo').value;
 kcTocado=false;$('#kcLbl').textContent=m==='p'?'Precio (c/100 VN)':'TIR buscada (%)';$('#kcV').value=m==='p'?n2(P,2):(a?n2(a.y*100,2):'');renderCalc()}
function renderCalc(){const t=$('#kcT').value;if(!t)return;const b=kcB(t),s=liq(),P0=priceOf(t),a0=analyze(b,P0,s);
 if(!a0){$('#kcOut').textContent='No hay datos para este papel.';$('#kcSens tbody').innerHTML='';return}
 if(!kcTocado)$('#kcV').value=$('#kcModo').value==='p'?n2(P0,2):n2(a0.y*100,2);
 const v=parseNum($('#kcV').value),M=Math.max(0,+$('#kcMonto').value||0);let P=P0;
 if($('#kcModo').value==='p'){if(v>0)P=v}else if(isFinite(v))P=pvAt(a0,v/100,s);
 const a=analyze(b,P,s);if(!a){$('#kcOut').textContent='Revisá el valor ingresado.';return}
 const dv=P/P0-1,sg=x=>(x>=0?'+':'−')+pct(Math.abs(x));
 $('#kcOut').innerHTML=`<b>${t}</b> a <b>US$ ${n2(P,2)}</b> → TIR <b class="pos">${pct(a.y)}</b> · duración ${n2(a.md)} · paridad ${pct(a.par,1)} · valor técnico ${n2(a.vt)}`+
  (Math.abs(dv)>1e-6?` · <span class="${dv>0?'neg':'pos'}">${sg(dv)} contra el precio de hoy (${n2(P0,2)})</span>`:' · <span class="mute">precio de hoy</span>');
 $('#kcSens tbody').innerHTML=[-3,-2,-1,-.5,0,.5,1,2,3].map(d=>{const y=a.y+d/100,Pd=pvAt(a,y,s),vv=Pd/P-1;
  return `<tr${d===0?' class="sel"':''}><td>${pct(y)}</td><td>${d===0?'hoy':(d>0?'+':'−')+n2(Math.abs(d),d%1?1:0)+' pp'}</td><td>${n2(Pd,2)}</td><td class="${vv>0?'pos':vv<0?'neg':''}">${d===0?'–':sg(vv)}</td><td>${d===0?'–':(vv>=0?'+':'−')+'US$ '+n2(Math.abs(M*vv),0)}</td></tr>`}).join('')}

/* ---- fondos comunes de inversión ---- */
let FCI=null;
const FCI_OBJ={liq:'Liquidez inmediata',tasa:'Ganarle al plazo fijo',cer:'Cubrirse de la inflación',dl:'Cubrirse del dólar oficial',usd:'Renta en dólares',acc:'Crecer con acciones',mix:'Combinar renta fija y acciones'};
function fciObj(f,tipo){const t=((f.bench||'')+' '+f.f).toLowerCase();
 if(tipo==='mm')return 'liq';if(tipo==='rv')return 'acc';if(f.m==='USD')return 'usd';
 if(/cer|inflaci|uva/.test(t))return 'cer';if(/linked|a3500|a 3500|com\.? ?a|devaluaci|tipo de cambio/.test(t))return 'dl';
 if(tipo==='rm')return 'mix';return 'tasa'}
function fciHor(f,tipo){const h=((f.h||'')+' '+(f.dur||'')).toLowerCase();if(tipo==='mm')return 'c';if(/largo/.test(h))return 'l';if(/medi/.test(h))return 'm';if(/corto/.test(h))return 'c';return tipo==='rv'?'l':tipo==='rm'?'m':'c'}
function fciPlazo(f,tipo){const h=fciHor(f,tipo);return tipo==='mm'?'Desde 1 día':h==='c'?'1 a 6 meses':h==='m'?'6 meses a 2 años':'Más de 2 años'}
function fciPerfil(f,tipo){const h=fciHor(f,tipo);if(tipo==='mm')return 'Conservador';if(tipo==='rv')return 'Agresivo';if(tipo==='rm')return h==='l'?'Agresivo':'Moderado';return h==='c'?'Conservador':h==='m'?'Moderado':'Agresivo'}
function fciResc(f,tipo){const d=f.liq;if(d===0||d==='0')return 'En el día';if(d>0)return `${d} día${d>1?'s':''} hábil${d>1?'es':''}`;return tipo==='mm'?'En el día':'–'}
function renderFCI(){const tb=$('#fciTbl tbody');if(!FCI||!FCI.fondos){tb.innerHTML='<tr><td colspan="10">Los datos de fondos se cargan con la próxima actualización automática.</td></tr>';$('#fciNota').textContent='';return}
 const tipo=$('#fciTipo').value,mon=$('#fciMon').value,q=$('#fciQ').value.trim().toLowerCase(),M=Math.max(0,+$('#fciMonto').value||0),ob=$('#fciObj').value,pf=$('#fciPerf').value;
 const tna=(r,d)=>r!=null&&d>0?r*365/d:null;
 const L=(FCI.fondos[tipo]||[]).filter(f=>f.m===mon&&(!q||(f.f+' '+(f.adm||'')).toLowerCase().includes(q))&&(!ob||fciObj(f,tipo)===ob)&&(!pf||fciPerfil(f,tipo)===pf)).map(f=>({...f,t30:tna(f.r30,f.d30),t7:tna(f.r7,f.d7)})).filter(f=>f.t30!=null).sort((a,b)=>b.t30-a.t30).slice(0,30);
 const S=mon==='USD'?'US$ ':'$ ';
 tb.innerHTML=L.length?L.map((f,i)=>`<tr><td>${i+1}</td><td>${esc(f.f)}${f.adm?`<br><span class="small mute">${esc(f.adm)}</span>`:''}${f.fee!=null&&f.fee!==''?`<br><span class="small mute">Honorarios: ${isFinite(+f.fee)?n2(+f.fee,2):esc(String(f.fee))}% anual</span>`:''}</td><td class="${f.t30>=0?'pos':'neg'}"><b>${pct(f.t30)}</b></td><td>${f.t7!=null?pct(f.t7):'–'}</td><td>${S}${n2(M*f.r30*30/f.d30,0)}</td><td class="small">${FCI_OBJ[fciObj(f,tipo)]}${f.bench?`<br><span class="mute">${esc(String(f.bench))}</span>`:''}</td><td class="small">${fciPlazo(f,tipo)}</td><td class="small">${fciPerfil(f,tipo)}</td><td class="small">${fciResc(f,tipo)}</td><td>${S}${f.pat>=1e9?n2(f.pat/1e9,1)+' mil M':n2(f.pat/1e6,0)+' M'}</td></tr>`).join(''):'<tr><td colspan="10">No hay fondos con ese filtro.</td></tr>';
 $('#fciNota').textContent=`Valores de cuotaparte al ${FCI.fecha?FCI.fecha.split('-').reverse().join('/'):'–'} (fuente: CNV, vía ArgentinaDatos). TNA = rendimiento del período llevado a un año. "En 30 días ganarías" repite el rendimiento de los últimos 30 días: es una referencia, no una promesa. Objetivo, plazo sugerido y perfil son una guía armada a partir del tipo de fondo, su horizonte y su benchmark: no reemplazan el reglamento ni tu perfil de inversor. Antes de suscribir mirá el reglamento, las comisiones y el plazo de rescate.`}

/* ---- descargas a Excel (CSV) ---- */
function bajarTabla(id,nombre){const t=$('#'+id);if(!t)return;const filas=[...t.querySelectorAll('tr')].filter(tr=>tr.children.length>1||tr.closest('thead'));
 if(filas.length<2){$('#xlsMsg').textContent='Esa tabla todavía está vacía: abrí primero su sección para que se cargue.';return}
 const csv=filas.map(tr=>[...tr.children].map(td=>{const i=td.querySelector('input');const v=(i?i.value:td.textContent).trim().replace(/\s+/g,' ');return '"'+v.replace(/"/g,'""')+'"'}).join(';')).join('\r\n');
 const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;
 a.download=`${nombre}_${new Date().toISOString().slice(0,10)}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);$('#xlsMsg').textContent='Listo: se descargó '+a.download+'.'}


/* ---- tasas: plazo fijo, caución, money market y Lecap ---- */
let TASAS=null;
const tnaN=v=>{v=+v;if(!isFinite(v)||v<=0)return null;return v>1.5?v/100:v};
function renderTasas(){const M=Math.max(0,+$('#tsMonto').value||0),D_=+$('#tsPlazo').value,s=liq(),rows=[];
 const tea=t=>Math.pow(1+t*D_/365,365/D_)-1,gan=t=>M*t*D_/365;
 if(TASAS&&TASAS.pf){const pf=TASAS.pf.map(x=>({e:x.e,t:tnaN(x.c)||tnaN(x.n),nc:!tnaN(x.c)})).filter(x=>x.t).sort((a,b)=>b.t-a.t).slice(0,6);
  for(const x of pf)rows.push({o:x.e,ti:'Plazo fijo',t:x.t,n:(x.nc?'Tasa para no clientes. ':'Tasa para clientes. ')+'Garantizado hasta el tope de SEDESA. No se puede retirar antes.'})}
 if(TASAS&&TASAS.cau&&TASAS.cau.length){const c=TASAS.cau.map(x=>({p:+x.p,t:tnaN(x.t)})).filter(x=>x.t).sort((a,b)=>Math.abs(a.p-D_)-Math.abs(b.p-D_))[0];
  if(c)rows.push({o:`Caución colocadora a ${c.p} día${c.p>1?'s':''}`,ti:'Caución',t:c.t,n:(c.p<D_?'Hay que renovarla al vencer, a la tasa de ese día. ':'')+'Se hace desde el broker, garantizada por BYMA.'})}
 if(FCI&&FCI.fondos&&FCI.fondos.mm){const mm=FCI.fondos.mm.filter(f=>f.m==='ARS'&&f.r30!=null&&f.d30>0).map(f=>({...f,t:f.r30*365/f.d30})).sort((a,b)=>b.t-a.t)[0];
  if(mm)rows.push({o:mm.f,ti:'Fondo money market',t:mm.t,n:'Rescate en el día. La tasa cambia todos los días (es lo que rindió los últimos 30). Las billeteras invierten en fondos como este.'})}
 const lec=PESOS.map(p=>{const d=Math.round((p.v-s)/864e5),F=vf[p.t]??p.f,P=pp[p.t]??p.p;return F>0&&P>0&&d>0?{t:p.t,tipo:p.tipo,d,r:(F/P-1)*365/d}:null}).filter(Boolean).sort((a,b)=>Math.abs(a.d-D_)-Math.abs(b.d-D_)).slice(0,2);
 for(const l of lec)rows.push({o:l.t,ti:l.tipo||'Letra',t:l.r,n:`Vence en ${l.d} días. Tasa fija asegurada hasta el vencimiento; si vendés antes, cobrás el precio de ese día.`});
 rows.sort((a,b)=>b.t-a.t);
 $('#tsTbl tbody').innerHTML=rows.length?rows.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.o)}${i===0?' <span class="small pos">la mejor tasa</span>':''}</td><td>${r.ti}</td><td><b>${pct(r.t)}</b></td><td>${pct(tea(r.t))}</td><td>$ ${n2(gan(r.t),0)}</td><td class="small">${r.n}</td></tr>`).join(''):'<tr><td colspan="7">Las tasas se cargan con la próxima actualización automática.</td></tr>';
 $('#tsNota').textContent=`Ganancia estimada a ${D_} días con la TNA de hoy, sin comisiones ni impuestos. Plazo fijo: tasa para $100.000 a 30 días informada al BCRA (puede variar según monto y plazo). Caución: IOL. Fuentes: BCRA y CNV, vía ArgentinaDatos.`}

/* ---- próximos pagos de todo el mercado ---- */
function renderPagos(){const s=liq(),dias=+$('#pagDias').value,que=$('#pagQue').value,hasta=new Date(+s+dias*864e5),mios={};
 for(const c of (CAL||[]))mios[c.t]=(mios[c.t]||0)+(+c.n||0);
 const L=[];for(const b of [...BONDS.map(x=>({b:x,sob:true})),...ONS.map(x=>({b:x,sob:false}))]){
  if(que==='sob'&&!b.sob||que==='on'&&b.sob||que==='mia'&&!mios[b.b.t])continue;
  const a=analyze(b.b,priceOf(b.b.t),s);if(!a)continue;
  for(const f of a.fut)if(f.d>=s&&f.d<=hasta)L.push({d:f.d,t:b.b.t,e:b.sob?'Tesoro Nacional':b.b.on.e,cup:f.cup,am:f.am,tot:f.tot,y:a.y,n:mios[b.b.t]||0})}
 L.sort((x,y)=>x.d-y.d||x.t.localeCompare(y.t));
 $('#pagTbl tbody').innerHTML=L.length?L.map(r=>`<tr${r.n?' class="sel"':''}><td>${fmtD(r.d)}</td><td class="tk">${r.t}${r.n?' <span class="small pos">en tu cartera</span>':''}</td><td>${esc(r.e)}</td><td>${n2(r.cup,3)}</td><td>${n2(r.am,3)}</td><td><b>${n2(r.tot,3)}</b></td><td>${pct(r.y)}</td><td>${r.n?'US$ '+n2(r.tot*r.n/100,2):'–'}</td></tr>`).join(''):'<tr><td colspan="8">No hay pagos en ese período.</td></tr>';
 const tot=L.reduce((s_,r)=>s_+(r.n?r.tot*r.n/100:0),0);
 $('#pagNota').textContent=`${L.length} pago${L.length===1?'':'s'} en los próximos ${dias} días.`+(tot>0?` Vos cobrás en total US$ ${n2(tot,2)} según Mi cartera.`:'')+' Para cobrar un pago tenés que tener el papel antes de la fecha de corte (normalmente 1 o 2 días hábiles antes del pago).'}

function renderPro(){if($('#proOk').hidden)return;renderAlertas();renderCarteras();renderEmpresas();renderCal();renderExpect();renderArb();renderRP();renderLiquidez();kcInit();renderCalc();renderFCI();renderTasas();renderPagos()}

/* ---- administrar (solo Silvio y Gonza): altas por mail y contenido Pro ---- */
let ADM_ROWS=[];
async function renderAdmin(){$('#adminBox').hidden=!ADMIN||!R.querySelector('[data-pc="adm"].on');R.querySelector('[data-pc="adm"]').hidden=!ADMIN;if(!ADMIN)return;
 const {data:rows,error}=await sb.from('rf_suscriptores').select('user_id,email,plan,activo,vence,creado').order('creado',{ascending:false});
 if(error){$('#admMsg').textContent='No se pudo leer la lista: '+error.message;return}
 ADM_ROWS=rows||[];drawAdmin();
 if(!$('#edCar').value)$('#edCar').value=JSON.stringify(CARTERAS||{actualizado:hoyAR(),perfiles:[]},null,1);
 if(!$('#edEmp').value)$('#edEmp').value=JSON.stringify(EMPRESAS||{actualizado:hoyAR(),empresas:[]},null,1);}
function admEstado(r){const hoy=hoyAR();const ok=r.activo&&(!r.vence||r.vence>=hoy);return !ok?'vencidos':(r.plan==='prueba'?'prueba':'pagos')}
function drawAdmin(){const rows=ADM_ROWS,q=($('#admQ').value||'').trim().toLowerCase(),f=$('#admF').value,hoy=new Date(hoyAR()+'T00:00:00Z');
 const c={prueba:0,pagos:0,vencidos:0};rows.forEach(r=>c[admEstado(r)]++);
 $('#admCnt').innerHTML=`<b>${rows.length}</b> registrados · <span class="pos">${c.prueba} en prueba</span> · <span class="pos">${c.pagos} pagos activos</span> · <span class="neg">${c.vencidos} vencidos</span>`;
 const dias=r=>r.vence?Math.round((new Date(r.vence+'T00:00:00Z')-hoy)/864e5):null;
 const lista=rows.filter(r=>(f==='todos'||admEstado(r)===f)&&(!q||String(r.email||'').toLowerCase().includes(q)))
  .sort((a,b)=>{const ea=admEstado(a)==='vencidos',eb=admEstado(b)==='vencidos';if(ea!==eb)return ea?1:-1;const da=dias(a),db=dias(b);return (da??1e9)-(db??1e9)});
 const lbl={prueba:'En prueba',pagos:'Activo',vencidos:'Vencido'};
 $('#admTbl tbody').innerHTML=lista.map(r=>{const e=admEstado(r),d=dias(r);
  return `<tr><td style="font-family:var(--sans)">${esc(r.email||'')}</td><td>${esc(r.plan||'–')}</td><td class="${e==='vencidos'?'neg':'pos'}">${lbl[e]}</td><td>${r.vence?esc(fDia(r.vence)):'–'}</td><td class="${d!=null&&d<=3&&e!=='vencidos'?'neg':''}">${d==null?'–':(d<0?'hace '+(-d):d)}</td>
  <td><button type="button" class="rf-b ghost chico" data-act="mes" data-mail="${esc(r.email)}">+1 mes</button> <button type="button" class="rf-b ghost chico" data-act="anio" data-mail="${esc(r.email)}">+1 año</button> <button type="button" class="rf-b ghost chico" data-act="off" data-mail="${esc(r.email)}">Desactivar</button></td></tr>`}).join('')||'<tr><td colspan="6" style="font-family:var(--sans)">'+(rows.length?'No hay nadie con ese filtro.':'Todavía no hay registrados.')+'</td></tr>';}
$('#admQ').addEventListener('input',drawAdmin);$('#admF').addEventListener('input',drawAdmin);
async function alta(mail,acc){mail=String(mail||'').trim().toLowerCase();if(!/^\S+@\S+\.\S+$/.test(mail)){$('#admMsg').textContent='Revisá el mail.';return}
 $('#admMsg').textContent='Guardando…';const {data,error}=await sb.rpc('rf_alta',{p_email:mail,p_accion:acc});
 $('#admMsg').textContent=error?'Error: '+error.message:acc==='off'?`Listo: ${mail} desactivado.`:`Listo: ${mail} con Pro de Renta Fija hasta el ${fDia(data&&data.vence)}.`;renderAdmin()}
$('#adminBox').addEventListener('click',async e=>{const b=e.target.closest('button[data-act],button[data-alta],button[data-ed]');if(!b)return;
 if(b.dataset.act)return alta(b.dataset.mail,b.dataset.act);
 if(b.dataset.alta){await alta($('#admMail').value,b.dataset.alta);if(!/^Error|Revisá/.test($('#admMsg').textContent))$('#admMail').value='';return}
 const id=b.dataset.ed,ta=$(id==='carteras'?'#edCar':'#edEmp'),msg=$(id==='carteras'?'#edCarMsg':'#edEmpMsg');let d;
 try{d=JSON.parse(ta.value)}catch(er){msg.textContent='El texto no es un JSON válido: '+er.message;msg.className='small neg';return}
 const avisos=[];
 if(id==='carteras'){if(!Array.isArray(d.perfiles)){msg.textContent='Falta la lista «perfiles».';msg.className='small neg';return}
  const conocidos=new Set([...BONDS.map(b=>b.t),...ONS.map(b=>b.t),...PESOS.map(q=>q.t),...CER.map(c=>c.t),...TAMARS.map(q=>q.t),...Object.keys(EXTRA)]);
  for(const p of d.perfiles){const s=(p.items||[]).reduce((a,x)=>a+(+x.pct||0),0);if(Math.abs(s-100)>.5)avisos.push(`«${p.perfil}» suma ${n2(s,1)}%`);for(const x of p.items||[])if(!conocidos.has(x.t))avisos.push(`${x.t} no está en la sección`)}}
 else if(!Array.isArray(d.empresas)){msg.textContent='Falta la lista «empresas».';msg.className='small neg';return}
 msg.textContent='Guardando…';msg.className='small';
 const {error}=await sb.from('rf_contenido').upsert({id,datos:d,actualizado:new Date().toISOString()});
 if(error){msg.textContent='No se pudo guardar: '+error.message;msg.className='small neg';return}
 if(id==='carteras'){CARTERAS=d;$('#carPerfil').innerHTML=''}else{EMPRESAS=d;$('#empSel').innerHTML=''}
 msg.textContent='Guardado ✓ Ya lo ven los suscriptores.'+(avisos.length?' Revisá: '+avisos.join(' · ')+'.':'');msg.className='small '+(avisos.length?'warn':'pos');initCarteras();renderPro()});
$('#proChips').addEventListener('click',e=>{if(e.target.closest('[data-pc="adm"]'))$('#adminBox').hidden=false});
{const d=new Date();d.setMonth(d.getMonth()+6);$('#lqFecha').value=d.toISOString().slice(0,10)}
for(const id of ['#cjDir','#cjMonto','#exMonto','#exInf','#exDev','#rpDelta','#rpMonto','#rpOns','#empSel','#carPerfil','#carMonto','#lqMon','#lqMonto','#lqFecha','#lqInfl'])$(id).addEventListener('input',renderPro);
$('#kcT').addEventListener('change',kcReset);$('#kcModo').addEventListener('change',kcReset);$('#kcV').addEventListener('input',()=>{kcTocado=true;renderCalc()});$('#kcMonto').addEventListener('input',renderCalc);
for(const id of ['#fciTipo','#fciMon','#fciQ','#fciMonto','#fciObj','#fciPerf'])$(id).addEventListener('input',renderFCI);
for(const id of ['#tsMonto','#tsPlazo'])$(id).addEventListener('input',renderTasas);
for(const id of ['#pagDias','#pagQue'])$(id).addEventListener('input',renderPagos);
$('#xlsBtns').addEventListener('click',e=>{const b=e.target.closest('[data-xls]');if(!b)return;const [id,n]=b.dataset.xls.split('|');bajarTabla(id,n)});
$('#carPerfil').addEventListener('change',renderPro);$('#lqMon').addEventListener('change',renderPro);

/* ---- precios publicados por el robot de Silvio (prices.json, IOL) ---- */
function precios(){fetch(SITE+'prices.json?t='+Math.floor(Date.now()/3e5),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{
 if(!j)return;
 for(const [t,v] of Object.entries(j.usd||{}))if(v>0&&t in SAMPLE)SAMPLE[t]=+v;
 if(j.a3500&&j.a3500.valor>0)A3500=+j.a3500.valor;for(const [t,v] of Object.entries(j.ars||{})){const q=PESOS.find(x=>x.t===t)||CER.find(x=>x.t===t);if(q&&v>0)q.p=+v;else if(EXTRA[t]&&v>0)EXTRA[t].P=+v;const tq=TAMARS.find(x=>x.t===t);if(tq&&v>0)tq.p=+v}
 if(j.cer&&Object.keys(j.cer).length)CERSER=j.cer;
 if(j.sobars)for(const [t,v] of Object.entries(j.sobars))if(v>0)SOBARS[t]=+v;
 if(j.onsars)for(const [t,v] of Object.entries(j.onsars))if(v>0)ONSARS[t]=+v;
 if(j.canje)CANJE=j.canje;
 if(j.fci)FCI=j.fci;
 if(j.tasas)TASAS=j.tasas;
 for(const [t,v] of Object.entries(j.ons||{}))if(v>0&&t in SAMPLE)SAMPLE[t]=+v;
 if(j.actualizado)PX_FECHA=String(j.actualizado);LIVE=true;all();
}).catch(()=>{})}
all();precios();
setInterval(()=>{if(!R.hidden)precios()},15*60*1000);
window.TA_rfIr=irTab;
}

/* ---- entrada desde la Terminal: mostrarTop("rf", pestaña) ---- */
window.TA_rf = sub => {
  R = document.getElementById("top-rf"); if (!R) return;
  if (!LISTO) { LISTO = true;
    try { arrancar(); } catch (e) { LISTO = false; console.error(e); R.innerHTML = '<div class="rf"><p class="mut" style="padding:30px 0">La Renta Fija no se pudo abrir. Probá recargar la página en un rato.</p></div>'; return; } }
  if (window.TA_rfIr) window.TA_rfIr(sub || TAB);
};
window.TA_rfTab = () => TAB;
// si la persona eligió Renta Fija antes de que cargara este archivo, se arma ahora
{ const r = document.getElementById("top-rf"); if (r && !r.hidden) window.TA_rf(); }
})();
