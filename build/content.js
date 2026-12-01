// Textos de las páginas de contenido. HTML. Todo propio.
const GLOSARIO = `
<p>Las palabras del ticket tal como se usan en Venezuela, Ecuador y entre los hispanos de Estados Unidos. Cuando una palabra cambia de país a país, se indica.</p>
<dl>
<dt>Logro</dt><dd>En Venezuela, la cuota de una selección, escrita en formato americano: -150 para el favorito, +130 para el no favorito. También se le dice logro a cada selección del ticket: "un parley de cinco logros". En Ecuador y en las casas con formato europeo se dice cuota y se escribe en decimal (1.67, 2.30).</dd>
<dt>Logro americano</dt><dd>Formato con signo. Un logro negativo dice cuánto hay que apostar para ganar 100: con -150 se apuestan 150 para ganar 100. Un logro positivo dice cuánto se gana por cada 100: con +130 se ganan 130 por cada 100 apostados. Es el formato de las taquillas de Venezuela y de las casas de Estados Unidos.</dd>
<dt>Cuota decimal</dt><dd>Un solo número que multiplica el monto para dar el premio, con la apuesta incluida. 1.67 significa que 100 pagan 167. Es el formato de Ecuabet, Betano, bet365 y la mayoría de casas de Ecuador, Perú, Colombia y Argentina.</dd>
<dt>Fracción</dt><dd>Ganancia sobre monto, escrita como fracción: 2/3 gana 2 por cada 3. Formato británico; aquí aparece solo como conversión.</dd>
<dt>Probabilidad implícita</dt><dd>La probabilidad que el logro lleva dentro. Se calcula como 1 dividido entre la cuota decimal: 1.67 es 60 %, 2.50 es 40 %. Sumadas para todos los resultados de un partido pasan del 100 %; la diferencia es el margen de la casa.</dd>
<dt>Directa</dt><dd>Apuesta a un solo logro. En las taquillas venezolanas, apuesta derecha o "por derecho"; en Ecuador, pronóstico directo. Premio igual a monto por cuota decimal.</dd>
<dt>Parley</dt><dd>Varios logros en un mismo ticket; todos tienen que ganar. Las cuotas se multiplican entre sí. En Venezuela se escribe con e; en Estados Unidos y México, parlay; en Ecuador y el resto de Sudamérica también se dice combinada, acumulada o múltiple. Es lo mismo.</dd>
<dt>Sistema</dt><dd>Varios parleys parciales armados con el mismo grupo de logros, cada uno pagado aparte. Un sistema 2 de 3 son tres parleys de dos con tres logros. Permite cobrar algo aunque falle un logro, a cambio de poner más monto. Ecuabet lo llama pronóstico sistema; Apuestas Royal, sistema; Betcris y las casas de Estados Unidos, round robin.</dd>
<dt>Round robin</dt><dd>Nombre americano del sistema k de n. Cuidado: en el Reino Unido "round robin" es otra apuesta distinta, de tres logros con apuestas condicionales. En esta calculadora round robin siempre significa sistema k de n.</dd>
<dt>Trixie, Patente, Yankee, Canadiense, Heinz, Super Heinz, Goliat</dt><dd>Sistemas con nombre propio para 3, 3, 4, 5, 6, 7 y 8 logros. Cubren todos los parleys posibles de ese grupo (la Patente añade además las directas). Aparecen con esos nombres en las plataformas nuevas de Venezuela bajo la opción Sistema.</dd>
<dt>Macho y hembra</dt><dd>Venezuela. El macho es el favorito, con logro negativo; la hembra es el no favorito, con logro positivo. A un no favorito que gana también se le dice batacazo.</dd>
<dt>Alta y baja</dt><dd>Apuesta al total de carreras, goles o puntos de un partido: alta si el total queda por encima de la línea de la casa, baja si queda por debajo. En Ecuador y en formato europeo, más de y menos de; en inglés, over y under. El logro típico es -110 o -120.</dd>
<dt>Run line y línea de goles o puntos</dt><dd>Ventaja o desventaja que la casa da a un equipo para emparejar el partido: run line de 1.5 carreras en béisbol, línea de goles en fútbol, spread en básquet y NFL. En formato europeo, hándicap. Para la calculadora es un logro más.</dd>
<dt>Empate / no acción</dt><dd>Un logro que no gana ni pierde: el partido se suspendió, el total cayó justo en la línea, el equipo no jugó. En las casas de la región el logro sale del ticket y el parley sigue con los demás; un parley de dos pasa a directa. En inglés, push o void. En la calculadora, marca el logro como Empate / no acción.</dd>
<dt>Monto</dt><dd>Lo que apuestas. En una directa o un parley es el monto del ticket. En un sistema puede ser el monto por cada apuesta o el monto total que se reparte entre ellas.</dd>
<dt>Premio</dt><dd>Lo que cobras si aciertas, con el monto incluido. Un parley de cuota combinada 8.90 con 100 de monto tiene un premio de 890.</dd>
<dt>Ganancia neta</dt><dd>El premio menos el monto. En el ejemplo anterior, 790.</dd>
<dt>Logro combinado</dt><dd>El producto de todos los logros del parley, en decimal. Multiplicado por el monto da el premio.</dd>
<dt>Bono por número de logros</dt><dd>Porcentaje extra que algunas casas suman a la ganancia de un parley ganador según cuántos logros tenga. Apuestas Royal lo llama Comboboost; FacilitoBet, Bono Extra; Bet593, Combiyapa; en Estados Unidos, parlay boost. Cada casa publica su tabla y su logro mínimo por selección. En la calculadora se activa en Ajustes.</dd>
<dt>Ticket</dt><dd>El comprobante de la apuesta, con sus logros y su monto. También boleto o cupón.</dd>
<dt>Sellar</dt><dd>Venezuela. Confirmar la apuesta en la taquilla o en la app: "sellar el parley".</dd>
<dt>Tope de ganancia</dt><dd>Máximo que una casa paga por ticket, sin importar el logro combinado. La calculadora no aplica topes; revisa las reglas de tu casa.</dd>
</dl>`;

const AYUDA = `
<h2>Calcular un parley</h2>
<ol>
<li>Elige Parley arriba del formulario. Es la opción por defecto.</li>
<li>Pon cuántas selecciones (logros) tiene tu ticket, de 2 a 15.</li>
<li>Escribe el monto. Es lo que pones en el ticket.</li>
<li>Escribe cada logro en el formato que uses: -150 y +130 en americano, 1.67 y 2.30 en decimal. Al lado aparece la conversión.</li>
<li>Deja cada logro en Ganó para ver cuánto pagaría el ticket completo. Para simular un resultado real, marca los que perdieron o quedaron en empate.</li>
<li>Pulsa Calcular. El ticket muestra el logro combinado (el producto de todos los logros), el premio (lo que cobras, con tu monto incluido) y la ganancia neta (premio menos monto).</li>
</ol>
<h2>Calcular una directa</h2>
<p>Elige Directa. Con un logro ves el premio de esa apuesta. Si pones varios logros, cada uno es una directa aparte con el mismo monto y abajo ves la suma. Sirve para comparar un grupo de directas con el parley que armarías con los mismos logros.</p>
<h2>Calcular un sistema</h2>
<p>Elige Sistema y después el tipo. Sistema k de n te deja elegir cuántas selecciones van en cada parley (k) y cuántas tienes (n); los sistemas con nombre (Trixie, Patente, Yankee, Canadiense, Heinz, Super Heinz, Goliat) fijan el número de selecciones. En el paso 2, Logros y monto, aparece el campo "El monto es": por cada apuesta del sistema, o un total que se reparte entre ellas. Con "Total, repartido (redondeo abajo)" cada apuesta se redondea hacia abajo al centavo y el total real puede quedar un poco por debajo del que escribiste. Con "Total, repartido exacto" el motor usa el valor exacto con decimales internos y el ticket muestra el monto por apuesta con cuatro decimales; las líneas del desglose se redondean por separado, y si su suma no coincide con el premio por un centavo, el ticket lo muestra como ajuste de redondeo.</p>
<p>En un sistema no se muestra el logro combinado: ese número es el producto de todos los logros y solo tiene sentido en un parley completo. El premio de un sistema sale de sumar cada parley parcial.</p>
<h2>Comparar</h2>
<p>Con los mismos logros y resultados, el botón Comparar muestra cuánto pagaría cada tipo de apuesta disponible: el parley completo, los sistemas k de n y los sistemas con nombre. Puedes comparar de dos formas: con el mismo monto por apuesta (cada tipo arriesga más cuantas más apuestas tenga) o con el mismo monto total (lo que pusiste en el ticket se reparte exacto entre las apuestas de cada tipo). La fila en verde es la de mayor ganancia neta con esos resultados; mira siempre la columna de monto total antes de decidir. No es una recomendación: cambia los resultados y cambia la fila. La comparación no incluye bonos.</p>
<h2>Formato de logro y moneda</h2>
<p>Arriba a la derecha eliges el formato del logro (americano, decimal o fracción) y la moneda. Si cambias el formato con logros ya escritos, se convierten solos. La moneda solo cambia el símbolo y los separadores: la calculadora no convierte entre monedas. Las dos cosas quedan guardadas en tu dispositivo.</p>
<h2>Bono por número de logros</h2>
<p>En Ajustes, elige la casa cuyo bono quieres aplicar o escribe tu propia tabla. El bono es un porcentaje extra sobre la ganancia neta de un parley ganador y crece con la cantidad de logros. Cada plantilla muestra su tabla de porcentajes, el logro mínimo por selección, el tope si lo hay (en la moneda del operador, que no cambia con la moneda que elijas aquí), la fuente y la fecha en que se consultó. Si un logro está por debajo del mínimo, no hay bono y la calculadora lo avisa. Las tablas vienen de las páginas públicas de los operadores y pueden cambiar; la cifra que manda es la de tu casa.</p>
<p>Cómo se redondea: el premio sin bono y la ganancia neta se redondean a dos decimales. El bono se calcula sobre esa ganancia neta ya redondeada y se redondea aparte. El premio final es la suma de los dos números que ves. El redondeo es el mismo en todo el sitio: a dos decimales, y cuando el tercer decimal es exactamente 5 se redondea al par (26.505 queda en 26.50 y 26.515 en 26.52), que es como redondean los sistemas de las casas.</p>
<h2>Empates y partidos suspendidos</h2>
<p>Marca el logro como Empate / no acción. Sale del cálculo y el parley se paga con los que quedan, que es lo que hacen las casas de la región. Un parley de dos con un empate se convierte en directa; un sistema recalcula cada parley parcial.</p>
<h2>Lo que la calculadora no hace</h2>
<p>No tiene cuotas en vivo ni te dice qué apostar. No aplica topes de ganancia por ticket ni reglas particulares de cada casa (mínimos, máximos, mercados excluidos del bono). El resultado es orientativo: el premio final lo fija tu casa con sus reglas.</p>
<h2>Compartir y guardar</h2>
<p>Copiar ticket pone el resumen en el portapapeles para pegarlo en WhatsApp o donde quieras. Compartir abre el menú de tu teléfono; si tu navegador no tiene ese menú, copia el ticket y te lo dice. Si usas una calculadora rápida (por ejemplo, Parley de 5 logros) puedes añadirla a la pantalla de inicio del teléfono desde el menú del navegador y queda como una app.</p>`;

const FINANCIA = `
<p>Este sitio es gratis y lo va a seguir siendo. Se mantiene con la publicidad que ves en la página: anuncios servidos por una red publicitaria, marcados como tales y separados de la calculadora.</p>
<p>No cobramos comisión de ninguna casa de apuestas, no tenemos enlaces de afiliado y no recomendamos dónde apostar. Las casas que se nombran en el glosario y en las plantillas de bono aparecen porque publican reglas o tablas que sirven para explicar el cálculo, no porque paguen por estar.</p>
<p>Si en el futuro cambia la forma de financiar el sitio, se dirá aquí mismo, con fecha.</p>
<p class="note">Borrador. Completar con el nombre de la empresa titular y la red publicitaria antes de publicar en el dominio definitivo.</p>`;

const RG = `
<p>Esta calculadora es para mayores de 18 años. Calcula cuánto pagaría una apuesta; no promete ganancias, no recomienda jugadas y no tiene cuotas en vivo.</p>
<p>Un parley paga mucho porque es difícil de acertar. Cinco logros al 55 % de probabilidad cada uno tienen un 5 % de probabilidad de entrar. El número grande en el ticket es el premio posible, no el esperado.</p>
<h2>Señales para parar</h2>
<ul>
<li>Apuestas más de lo que habías decidido, o dinero que necesitas para otra cosa.</li>
<li>Juegas para recuperar lo perdido.</li>
<li>Escondes cuánto apuestas, o el juego te quita el sueño.</li>
</ul>
<h2>Dónde pedir ayuda</h2>
<p>Las casas autorizadas ofrecen límites de depósito y autoexclusión; úsalos. Si el juego dejó de ser entretenimiento, habla con alguien de confianza y busca el servicio de ayuda de tu país.</p>
<p class="note">Borrador. Añadir las líneas de ayuda por país (Venezuela, Ecuador, Estados Unidos: 1-800-GAMBLER) con número verificado antes de publicar.</p>`;

const PRIVACIDAD = `
<p>La calculadora funciona en tu navegador. Los logros y montos que escribes no se envían a ningún servidor: el cálculo se hace en tu dispositivo.</p>
<p>Los ajustes (formato de logro, moneda, tipo de monto y tabla de bono) se guardan en el almacenamiento local de tu navegador para que no tengas que volver a ponerlos. Puedes borrarlos limpiando los datos del sitio en tu navegador.</p>
<p>El sitio muestra publicidad servida por una red publicitaria, que puede usar cookies para medir audiencia y mostrar anuncios. También usa una herramienta de estadísticas de visitas.</p>
<p class="note">Borrador. Completar con el titular, la red publicitaria, la herramienta de analítica, la base legal aplicable y el canal de contacto antes de publicar.</p>`;

const TERMINOS = `
<p>La calculadora se ofrece tal cual, sin garantía. Los resultados son orientativos: cada casa de apuestas liquida con sus propias reglas, topes y condiciones, y esas reglas mandan sobre cualquier número que veas aquí.</p>
<p>No ofrecemos apuestas, no intermediamos con casas de apuestas y no damos consejos sobre qué jugar. El uso del sitio es para mayores de 18 años.</p>
<p>El motor de cálculo, los textos y el diseño son propios. Puedes enlazar a cualquier página del sitio; no copies las páginas enteras.</p>
<p class="note">Borrador. Completar con el titular y la jurisdicción antes de publicar.</p>`;

const CONTACTO = `
<p>Si encuentras un cálculo que no cuadra con lo que pagó tu casa, escríbenos con el ticket (logros, resultados, monto y lo que te pagaron) y lo revisamos. Si quieres proponer una calculadora o una palabra para el glosario, también.</p>
<p class="note">Borrador. Añadir el correo o formulario de contacto antes de publicar.</p>`;

module.exports = { GLOSARIO, AYUDA, FINANCIA, RG, PRIVACIDAD, TERMINOS, CONTACTO };
