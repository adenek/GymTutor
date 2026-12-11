/* Schémas locaux : mathématiques fondamentales, physique et lecture littéraire. */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const C = { blue:'#205fc0', green:'#16816b', orange:'#b66a1c', purple:'#7851a4', ink:'#233b58', muted:'#58708d', light:'#edf3fc', line:'#c6d6e9' };
  const state = new Map(); let serial = 0;
  const num = x => Number(x.toPrecision(6)).toLocaleString('fr-FR', {maximumFractionDigits:5});
  function finite(values) { if (!values.every(Number.isFinite)) throw new RangeError('Les valeurs doivent être finies.'); }
  function calculate(kind, p = {}) {
    switch (kind) {
      case 'discount': { const { price=800, percent=15 }=p;finite([price,percent]);if(price<0||percent<0||percent>100)throw new RangeError('Prix ou remise invalide.');return { saving:price*percent/100, paid:price*(1-percent/100) }; }
      case 'triangle': { const { a=6,b=8 }=p;finite([a,b]);if(a<=0||b<=0)throw new RangeError('Côtés strictement positifs.');return {a,b,c:Math.hypot(a,b),area:a*b/2}; }
      case 'volume': { const { base=15,height=8 }=p;finite([base,height]);if(base<=0||height<=0)throw new RangeError('Dimensions strictement positives.');return {prism:base*height,pyramid:base*height/3}; }
      case 'distance3d': { const { x=2,y=3,z=6 }=p;finite([x,y,z]);return {distance:Math.hypot(x,y,z),squared:x*x+y*y+z*z}; }
      case 'statistics': { const values=p.values||[1,3,5];if(!Array.isArray(values)||!values.length)throw new RangeError('Série non vide.');finite(values);const mean=values.reduce((a,b)=>a+b,0)/values.length;const variance=values.reduce((t,v)=>t+(v-mean)**2,0)/values.length;const sorted=[...values].sort((a,b)=>a-b);return {mean,variance,sd:Math.sqrt(variance),median:(sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2}; }
      case 'combinations': { const { n=8,k=3 }=p;if(!Number.isInteger(n)||!Number.isInteger(k)||n<0||k<0||k>n||n>50)throw new RangeError('Entiers : 0 ≤ k ≤ n ≤ 50.');let count=1;for(let i=1;i<=Math.min(k,n-k);i++)count=count*(n-i+1)/i;return {count:Math.round(count)}; }
      case 'circular': { const {mass=2,radius=4,speed=6}=p;finite([mass,radius,speed]);if(mass<=0||radius<=0||speed<0)throw new RangeError('Paramètres du cercle invalides.');return {acceleration:speed**2/radius,force:mass*speed**2/radius}; }
      case 'expansion': { const {alpha=.000012,length=2,deltaT=50}=p;finite([alpha,length,deltaT]);if(length<=0)throw new RangeError('Longueur positive.');return {deltaL:alpha*length*deltaT}; }
      case 'capacitor': {const {capacity=20e-6,voltage=12}=p;finite([capacity,voltage]);if(capacity<=0)throw new RangeError('Capacité positive.');return {charge:capacity*voltage,energy:capacity*voltage**2/2};}
      case 'circuit': {const {emf=12,resistance=5,internal=1}=p;finite([emf,resistance,internal]);if(resistance<0||internal<0||resistance+internal<=0)throw new RangeError('Résistance totale positive.');const current=emf/(resistance+internal);return {current,externalDrop:current*resistance,internalDrop:current*internal};}
      case 'transformer': {const {voltage=230,primary=1000,secondary=200}=p;finite([voltage,primary,secondary]);if(voltage<0||primary<=0||secondary<=0)throw new RangeError('Paramètres du transformateur invalides.');return {output:voltage*secondary/primary,ratio:secondary/primary};}
      default: throw new RangeError('Modèle inconnu.');
    }
  }
  const escapeXml = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  function virtualNode(tag) {
    return {tag,attributes:{},children:[],textContent:'',setAttribute(key,value){this.attributes[key]=value;},append(...nodes){this.children.push(...nodes);},
      get outerHTML(){return `<${this.tag}${Object.entries(this.attributes).map(([key,value])=>` ${key}="${escapeXml(value)}"`).join('')}>${escapeXml(this.textContent)}${this.children.map(node=>node.outerHTML).join('')}</${this.tag}>`;}};
  }
  function svgNode(tag, attrs={}, text, virtual=false) {const node=virtual?virtualNode(tag):document.createElementNS(NS,tag);Object.entries(attrs).forEach(([key,value])=>node.setAttribute(key,String(value)));if(text!==undefined)node.textContent=text;return node;}
  function drawing(title, description, virtual=false) {
    const node=(tag,attrs,text)=>svgNode(tag,attrs,text,virtual);
    const svg=node('svg',{xmlns:NS,viewBox:'0 0 480 320',role:'img','aria-labelledby':`foundation-title-${++serial} foundation-desc-${serial}`});
    svg.append(node('title',{id:`foundation-title-${serial}`},title),node('desc',{id:`foundation-desc-${serial}`},description));
    const markerId=`foundation-arrow-${serial}`;
    const defs=node('defs'),markerIds=new Map();
    const markerFor=color=>{if(markerIds.has(color))return markerIds.get(color);const id=`${markerId}-${markerIds.size}`;const marker=node('marker',{id,markerWidth:9,markerHeight:9,refX:7,refY:4,orient:'auto',markerUnits:'userSpaceOnUse'});marker.append(node('path',{d:'M0,0 L8,4 L0,8',fill:color}));defs.append(marker);markerIds.set(color,id);return id;};svg.append(defs);
    const add=(tag,attrs,text)=>{const element=node(tag,attrs,text);svg.append(element);return element;};
    const line=(x1,y1,x2,y2,color=C.line,extra={})=>add('line',{x1,y1,x2,y2,stroke:color,'stroke-width':2,...extra});
    const text=(x,y,value,color=C.ink,size=17,anchor='middle')=>add('text',{x,y,fill:color,'font-size':size,'text-anchor':anchor,'font-family':'Segoe UI, Arial, sans-serif'},value);
    const rect=(x,y,w,h,color=C.light,extra={})=>add('rect',{x,y,width:w,height:h,rx:8,fill:color,...extra});
    const circle=(x,y,r,color=C.blue,extra={})=>add('circle',{cx:x,cy:y,r,fill:color,...extra});
    const arrow=(x1,y1,x2,y2,color=C.blue)=>line(x1,y1,x2,y2,color,{'marker-end':`url(#${markerFor(color)})`});
    const words=(x,y,rows,color=C.ink,size=17)=>rows.forEach((value,i)=>text(x,y+i*24,value,color,size));
    const box=(x,y,w,h,rows,color=C.light)=>{rect(x,y,w,h,color);words(x+w/2,y+(h-(rows.length-1)*24)/2+6,rows);};
    return {svg,add,line,text,rect,circle,arrow,words,box};
  }
  function chain(d, labels, y=118) {
    const width=400/labels.length,gap=14,start=40;
    labels.forEach((rows,i)=>{d.box(start+i*width,y,width-gap,88,rows);if(i<labels.length-1)d.arrow(start+(i+1)*width-gap+2,y+44,start+(i+1)*width-3,y+44);});
  }
  function plotAxes(d, xmin=-4,xmax=5,ymin=-3,ymax=4) {
    const X=x=>50+(x-xmin)*380/(xmax-xmin),Y=y=>270-(y-ymin)*220/(ymax-ymin);
    for(let x=xmin;x<=xmax;x++)d.line(X(x),50,X(x),270,'#e3ebf6');for(let y=ymin;y<=ymax;y++)d.line(50,Y(y),430,Y(y),'#e3ebf6');
    d.arrow(50,Y(0),439,Y(0));d.arrow(X(0),278,X(0),42);d.text(444,Y(0)-8,'x');d.text(X(0)+13,40,'y');return {X,Y};
  }
  const definitions = {
    'm-nombres': {
      title:'Comparer des parts de même taille', caption:'3/4 = 9/12 et 5/6 = 10/12 : la deuxième bande contient une part de plus. La différence vaut donc −1/12.', caution:'Chaque bande représente la même unité entière ; les cases ont alors la même valeur.',
      draw(d){[[9,'3/4 = 9/12',C.blue],[10,'5/6 = 10/12',C.green]].forEach(([filled,label,color],r)=>{d.text(240,62+r*100,label);for(let i=0;i<12;i++)d.rect(48+i*32,82+r*100,29,42,i<filled?color:'#e8edf4',{rx:2});});d.text(240,292,'9 parts − 10 parts = −1 part sur 12',C.purple,18);}
    },
    'm-proportions': {
      title:'Voir une remise de 15 %',caption:'Sur 800 Kč, chaque tranche de 5 % vaut 40 Kč. Trois tranches retirées représentent 120 Kč : on paie 680 Kč.',caution:'La remise se calcule sur le prix initial ; une deuxième variation porterait sur le nouveau prix.',
      draw(d){d.text(240,56,'Prix initial : 800 Kč');for(let i=0;i<20;i++)d.rect(40+i*20,88,18,74,i<17?C.blue:C.orange,{rx:2});d.words(204,212,['85 % payés','680 Kč'],C.blue,20);d.words(400,212,['15 % retirés','120 Kč'],C.orange,18);}
    },
    'm-puissances': {
      title:'Un exposant compte des facteurs',caption:'2³ est un produit de trois facteurs égaux à 2. Les huit extrémités de l’arbre montrent les 2 × 2 × 2 possibilités.',caution:'Cet arbre illustre un exposant entier positif ; les exposants nuls, négatifs ou rationnels se définissent autrement.',
      draw(d){d.text(240,34,'2³ = 2 × 2 × 2 = 8',C.blue,23);const levels=[[240],[140,340],[90,190,290,390],[62,112,162,212,262,312,362,412]];levels.forEach((xs,row)=>xs.forEach((x,i)=>{if(row) d.line(levels[row-1][Math.floor(i/2)],70+(row-1)*62,x,70+row*62);d.circle(x,70+row*62,9,row===3?C.green:C.blue);}));d.text(240,305,'Trois choix successifs à deux branches',C.muted,16);}
    },
    'm-expressions': {
      title:'La distributivité par les aires',caption:'Le grand rectangle de hauteur a se partage en deux rectangles : a × b et a × c. Leurs aires s’additionnent.',caution:'Le dessin utilise des longueurs positives pour visualiser une identité algébrique qui reste valable pour toutes expressions définies.',
      draw(d){d.rect(70,95,210,135,'#dce9ff',{rx:0,stroke:C.blue});d.rect(280,95,115,135,'#d9efe8',{rx:0,stroke:C.green});d.text(173,170,'ab',C.blue,28);d.text(339,170,'ac',C.green,28);d.text(173,76,'b');d.text(339,76,'c');d.text(48,168,'a');d.text(240,287,'a(b + c) = ab + ac',C.purple,23);}
    },
    'm-geometrie-plane': {
      title:'Un triangle rectangle : 6, 8 et 10',caption:'Les côtés perpendiculaires mesurent 6 cm et 8 cm. L’hypoténuse opposée à l’angle droit mesure √(6² + 8²) = 10 cm.',caution:'Pythagore exige un triangle rectangle ; la perspective du dessin ne suffit pas à le prouver.',
      draw(d){d.add('path',{d:'M100 250 L100 70 L340 250 Z',fill:'#edf3ff',stroke:C.blue,'stroke-width':3});d.add('path',{d:'M100 227 L123 227 L123 250',fill:'none',stroke:C.green,'stroke-width':2});d.text(69,165,'6 cm');d.text(220,283,'8 cm');d.text(250,146,'10 cm',C.purple,21);d.text(240,32,'6² + 8² = 100 = 10²',C.blue,21);}
    },
    'm-constructions': {
      title:'La symétrie centrale autour de O',caption:'A(3 ; −2) devient A′(−3 ; 2). O est le milieu de [AA′] : les deux déplacements sont opposés.',caution:'Le quadrillage représente un repère orthonormé ; les coordonnées changent de signe pour un centre à l’origine.',
      draw(d){const {X,Y}=plotAxes(d);d.line(X(-3),Y(2),X(3),Y(-2),C.purple,{'stroke-dasharray':'7 5'});d.circle(X(3),Y(-2),7);d.circle(X(-3),Y(2),7,C.green);d.text(X(3),Y(-2)+26,'A(3 ; −2)',C.blue,16);d.text(X(-3)+30,Y(2)-14,'A′(−3 ; 2)',C.green,16);d.text(X(0)+13,Y(0)+22,'O');}
    },
    'm-solides': {
      title:'Même base et même hauteur',caption:'Un prisme a pour volume Bh. Une pyramide de même base et de même hauteur a pour volume Bh/3.',caution:'Le dessin est schématique ; B est une aire et h la hauteur perpendiculaire, pas une arête oblique.',
      draw(d){d.add('path',{d:'M50 250 L150 250 L190 216 L90 216 Z M50 250 V100 L150 100 L190 66 V216 M150 100 V250 M50 100 L90 66 L190 66',fill:'#e7effe',stroke:C.blue,'stroke-width':2});d.add('path',{d:'M290 250 L390 250 L430 216 L330 216 Z M290 250 L360 66 L390 250 M360 66 L430 216 M360 66 L330 216',fill:'#e1f1e9',stroke:C.green,'stroke-width':2});d.line(360,66,360,233,C.orange,{'stroke-dasharray':'5 4'});d.text(115,285,'V = Bh',C.blue,22);d.text(360,285,'V = Bh/3',C.green,22);d.text(376,157,'h',C.orange);d.text(360,239,'B',C.green);d.text(240,30,'B = 15 cm² ; h = 8 cm');}
    },
    'm-donnees': {
      title:'Moyenne et médiane : deux questions',caption:'Dans 2, 3, 3, 8, la moyenne vaut 4 et la médiane 3. La grande valeur 8 influence la moyenne.',caution:'La moyenne résume un total ; la médiane partage la série triée. Aucune ne décrit toute la distribution.',
      draw(d){d.line(50,260,440,260);[2,3,3,8].forEach((v,i)=>{d.rect(75+i*85,260-v*22,48,v*22,C.blue,{rx:3});d.text(99+i*85,286,String(v));});d.line(50,172,440,172,C.orange,{'stroke-dasharray':'6 4'});d.text(240,52,'Moyenne = 4 ; médiane = 3',C.ink,21);d.text(438,163,'4',C.orange,17,'end');}
    },
    'm-logique': {
      title:'Union et intersection',caption:'A ∩ B contient les éléments communs. Pour compter A ∪ B, on soustrait une fois l’intersection comptée dans A et dans B.',caution:'Ce schéma d’ensembles n’est pas une échelle de probabilités : la taille des surfaces ne fixe aucun effectif.',
      draw(d){d.rect(40,52,400,214,'#f8faff',{stroke:C.line});d.add('ellipse',{cx:190,cy:157,rx:104,ry:83,fill:'#bbd2fb','fill-opacity':.7,stroke:C.blue,'stroke-width':2});d.add('ellipse',{cx:290,cy:157,rx:104,ry:83,fill:'#b3e1cd','fill-opacity':.7,stroke:C.green,'stroke-width':2});d.text(145,158,'A');d.text(335,158,'B');d.words(240,148,['A ∩ B'],C.purple,18);d.text(240,302,'|A ∪ B| = |A| + |B| − |A ∩ B|',C.ink,18);}
    },
    'm-inequations': {
      title:'L’ensemble x < −2 sur une droite',caption:'Le point −2 est exclu : le cercle est vide. Toutes les valeurs à sa gauche satisfont −2x + 3 > 7.',caution:'La flèche indique une demi-droite infinie ; ce n’est pas un segment limité au bord du dessin.',
      draw(d){d.arrow(40,160,444,160,C.muted);for(let n=-6;n<=2;n++){const x=50+(n+6)*46;d.line(x,151,x,169);d.text(x,196,String(n),C.muted,16);}d.line(45,160,234,160,C.blue,{'stroke-width':7});d.add('path',{d:'M58 149 L43 160 L58 171',fill:'none',stroke:C.blue,'stroke-width':4});d.circle(234,160,9,'white',{stroke:C.blue,'stroke-width':3});d.text(240,68,'−2x + 3 > 7  ⇒  x < −2',C.blue,22);d.text(240,275,']−∞ ; −2[',C.purple,25);}
    },
    'm-equations-domaines': {
      title:'Filtrer les candidats par les conditions',caption:'Pour √(x + 1) = x − 1, les deux membres imposent x ≥ 1. Le carré donne 0 et 3 ; seul 3 est admissible et vérifie l’original.',caution:'Élever au carré peut ajouter des candidats ; il faut conserver les conditions et vérifier l’équation de départ.',
      draw(d){chain(d,[['Conditions','x ≥ 1'],['Candidats','0 ou 3'],['Vérification','x = 3']],102);d.text(240,47,'√(x + 1) = x − 1',C.blue,23);d.text(240,244,'0 est rejeté : 0 < 1',C.orange,20);d.text(240,280,'3 convient : √4 = 2',C.green,20);}
    },
    'm-espace': {
      title:'Trois déplacements perpendiculaires',caption:'Entre A(0 ; 0 ; 0) et B(2 ; 3 ; 6), les écarts perpendiculaires donnent AB² = 2² + 3² + 6² = 49.',caution:'Il s’agit d’une projection en perspective d’un repère orthonormé ; les angles du dessin ne sont pas tous conservés.',
      draw(d){d.line(100,250,330,250);d.line(330,250,390,190);d.line(390,190,390,55);d.line(100,250,390,55,C.purple,{'stroke-width':4});d.line(100,250,390,190,C.blue,{'stroke-dasharray':'6 4'});d.text(209,278,'2');d.text(374,239,'3');d.text(414,129,'6');d.text(240,126,'AB = 7',C.purple,23);d.text(84,269,'A');d.text(405,49,'B');d.text(240,28,'Pythagore dans l’espace');}
    },
    'm-vecteurs': {
      title:'Une direction et une normale',caption:'Depuis A(1 ; 2), le vecteur u = (3 ; −1) conduit à B(4 ; 1). La normale n = (1 ; 3) est perpendiculaire à u car leur produit scalaire vaut 0.',caution:'Le repère est orthonormé ; les vecteurs sont représentés avec une origine commune pour comparer leurs directions.',
      draw(d){const {X,Y}=plotAxes(d,-1,6,-1,6);d.line(X(-1),Y(8/3),X(6),Y(1/3),C.line);d.arrow(X(1),Y(2),X(4),Y(1),C.blue);d.arrow(X(1),Y(2),X(2),Y(5),C.green);d.circle(X(1),Y(2),5);d.text(X(1)-15,Y(2)+23,'A');d.text(X(4)+10,Y(1)+24,'B');d.text(X(3),Y(1)+10,'u',C.blue,20);d.text(X(2)+18,Y(4),'n',C.green,20);d.text(240,305,'x + 3y − 7 = 0',C.purple,21);}
    },
    'm-combinatoire': {
      title:'Un groupe n’est pas un ordre',caption:'Les six ordres de A, B et C décrivent un seul groupe de trois personnes. On divise donc le comptage ordonné par 3! = 6.',caution:'La division par k! convient à des choix sans répétition, quand aucun rôle ni ordre ne distingue les personnes.',
      draw(d){['ABC','ACB','BAC','BCA','CAB','CBA'].forEach((s,i)=>d.box(35+(i%3)*145,45+Math.floor(i/3)*70,120,48,[s]));d.arrow(240,183,240,218);d.box(150,228,180,54,['{A, B, C}'],'#dff1e8');d.text(240,312,'C(8, 3) = 336 / 6 = 56',C.blue,18);}
    },
    'm-probabilites': {
      title:'Deux lancers indépendants',caption:'Pour deux lancers d’une pièce équilibrée, FF, FP, PF et PP ont chacun une probabilité 1/4. Trois issues donnent au moins une face.',caution:'Le produit 1/2 × 1/2 exige ici l’indépendance ; les quatre issues sont équiprobables dans ce modèle.',
      draw(d){d.circle(50,160,6);d.arrow(57,157,165,83);d.arrow(57,163,165,237);d.text(183,78,'F');d.text(183,247,'P');[['FF',73,35],['FP',73,115],['PF',237,205],['PP',237,285]].forEach(([label,y,toY],i)=>{d.arrow(200,y,330,toY);d.box(344,toY-20,94,38,[label],i<3?'#dff1e8':'#f9e6d7');});d.text(104,95,'1/2',C.muted,16);d.text(104,245,'1/2',C.muted,16);d.text(278,160,'1/2 par branche',C.muted,14);}
    },
    'm-statistiques': {
      title:'Mesurer la dispersion autour de la moyenne',caption:'Pour 1, 3, 5, la moyenne vaut 3. Les carrés des écarts sont 4, 0, 4 ; la variance de population vaut 8/3.',caution:'Le diviseur est n pour cette variance descriptive de population ; l’estimation corrigée d’un échantillon utilise une autre convention.',
      draw(d){d.line(60,120,430,120,C.muted);[1,3,5].forEach((v,i)=>{const x=90+i*150;d.circle(x,120,10,i===1?C.green:C.blue);d.text(x,90,String(v),C.ink,23);d.words(x,192,[['Écart : −2','Carré : 4'],['Écart : 0','Carré : 0'],['Écart : +2','Carré : 4']][i],C.ink,17);});d.text(240,45,'Moyenne m = 3',C.green,21);d.text(240,292,'σ = √(8/3) ≈ 1,633',C.purple,22);}
    },
    'p-mesures': {
      title:'Convertir avant de diviser',caption:'La masse et le volume doivent utiliser des unités compatibles. 540 g = 0,540 kg et 200 cm³ = 0,000200 m³ donnent ρ = 2 700 kg/m³.',caution:'La conversion de cm³ vers m³ est cubique : 1 cm³ = 10⁻⁶ m³.',
      draw(d){d.box(30,55,180,64,['540 g']);d.box(270,55,180,64,['0,540 kg']);d.arrow(213,87,266,87);d.text(240,65,'÷ 1 000',C.muted,14);d.box(30,157,180,64,['200 cm³']);d.box(270,157,180,64,['0,000200 m³']);d.arrow(213,189,266,189);d.text(240,166,'× 10⁻⁶',C.muted,14);d.text(240,287,'ρ = m/V = 2 700 kg/m³',C.blue,22);}
    },
    'p-terre-univers': {
      title:'Un trajet de lumière, un temps d’aller',caption:'À 300 000 km/s, la lumière parcourt 150 millions de kilomètres en 500 s. Ce calcul utilise un temps d’aller simple.',caution:'Le Soleil et la Terre, leurs tailles et leur distance ne sont pas dessinés à la même échelle.',
      draw(d){d.circle(80,147,38,C.orange);d.circle(395,147,17,C.blue);d.arrow(125,147,371,147);d.text(80,214,'Soleil');d.text(394,214,'Terre');d.words(240,76,['c = 300 000 km/s','Δt = 500 s'],C.ink,18);d.text(240,284,'d = cΔt = 150 000 000 km',C.purple,21);}
    },
    'p-gravitation': {
      title:'Changer de direction : une accélération',caption:'Dans un mouvement circulaire uniforme, la vitesse est tangente au cercle, tandis que l’accélération et la résultante pointent vers le centre.',caution:'Le centre ne fournit pas une force supplémentaire : on identifie les interactions réelles, par exemple la gravitation en orbite.',
      draw(d){d.circle(220,174,99,'none',{stroke:C.line,'stroke-width':3});d.circle(220,174,10,C.orange);d.circle(319,174,10,C.blue);d.arrow(312,174,237,174,C.green);d.arrow(319,160,319,58,C.blue);d.text(348,84,'v',C.blue,23);d.text(276,200,'F, a',C.green,20);d.text(193,194,'centre',C.muted,15);d.text(240,29,'a = v²/r ; F = ma',C.ink,23);d.text(240,305,'m = 2 kg, r = 4 m, v = 6 m/s → F = 18 N',C.ink,16);}
    },
    'p-materiaux': {
      title:'Dilatation d’une tige',caption:'Une tige de 2 m avec α = 12 × 10⁻⁶ K⁻¹ s’allonge de 1,2 mm lorsque sa température augmente de 50 K.',caution:'L’allongement est exagéré sur le dessin ; la relation est un modèle de faible dilatation avec α supposé constant.',
      draw(d){d.rect(50,86,300,32,'#c9daf5');d.rect(50,174,340,32,'#d9eadd');d.line(350,72,350,220,C.muted,{'stroke-dasharray':'5 4'});d.line(390,160,390,220,C.orange);d.arrow(354,229,388,229,C.orange);d.text(204,67,'Avant : L₀ = 2 m');d.text(211,158,'Après : L₀ + ΔL');d.text(382,257,'ΔL',C.orange,19);d.text(240,303,'ΔL = αL₀ΔT = 0,0012 m',C.blue,21);}
    },
    'p-electrostatique': {
      title:'Deux plaques, des charges opposées',caption:'Un condensateur de 20 μF sous 12 V porte +240 μC sur une plaque et −240 μC sur l’autre. Entre de grandes plaques, le champ est approximativement uniforme loin des bords.',caution:'Le modèle E = |U|/d suppose un champ uniforme ; le dessin ne représente pas les effets de bord.',
      draw(d){d.rect(100,63,20,195,'#ead9ce');d.rect(360,63,20,195,'#d4e3fa');[92,140,188,236].forEach(y=>{d.text(110,y,'+',C.orange,24);d.text(370,y,'−',C.blue,24);d.arrow(145,y-6,338,y-6);});d.text(111,37,'+Q',C.orange,22);d.text(370,37,'−Q',C.blue,22);d.text(240,158,'E',C.blue,23);d.text(240,300,'Q = CU ; U = 12 V',C.purple,23);}
    },
    'p-courant': {
      title:'Le courant dépend de tout le circuit',caption:'La pile idéale de 12 V alimente une résistance interne de 1 Ω et une résistance extérieure de 5 Ω. Le courant vaut 2 A ; les chutes de tension sont 2 V et 10 V.',caution:'Ce modèle continu suppose des résistances ohmiques ; il ne décrit pas automatiquement une diode ou un gaz ionisé.',
      draw(d){d.add('path',{d:'M70 165 V78 H176 M247 78 H410 V245 H70 V192',fill:'none',stroke:C.blue,'stroke-width':3});d.line(45,165,95,165,C.orange,{'stroke-width':4});d.line(56,190,84,190,C.orange,{'stroke-width':4});d.rect(176,63,71,30,'#e9def8',{stroke:C.purple,'stroke-width':2,rx:1});d.rect(395,135,30,71,'#dceee5',{stroke:C.green,'stroke-width':2,rx:1});d.text(211,47,'r = 1 Ω',C.purple,18);d.text(334,178,'R = 5 Ω',C.green,18);d.text(66,282,'ℰ = 12 V',C.orange,18);d.arrow(287,78,350,78);d.text(320,54,'I = 2 A',C.blue,18);}
    },
    'p-alternatif': {
      title:'Transformer une tension alternative',caption:'Dans le transformateur idéal, U₂/U₁ = N₂/N₁. Avec 1 000 et 200 spires, une tension primaire de 230 V efficaces devient 46 V efficaces.',caution:'Le modèle suppose une alimentation alternative et un transformateur idéal ; le rapport n’est pas une perte de puissance.',
      draw(d){d.rect(205,70,70,160,'#ebedf1',{stroke:C.muted,rx:4});for(let i=0;i<8;i++)d.add('ellipse',{cx:195,cy:86+i*18,rx:32,ry:12,fill:'none',stroke:C.blue,'stroke-width':3});for(let i=0;i<4;i++)d.add('ellipse',{cx:285,cy:113+i*24,rx:32,ry:12,fill:'none',stroke:C.green,'stroke-width':3});d.words(92,97,['Primaire','1 000 spires','230 V'],C.blue,18);d.words(388,97,['Secondaire','200 spires','46 V'],C.green,18);d.text(240,284,'Rapport 1/5',C.purple,23);d.text(240,310,'Les boucles dessinées ne comptent pas les spires réelles.',C.muted,13);}
    },
    'l-lire': {
      title:'Auteur, narrateur et personnage',caption:'L’auteur est une personne réelle. Le narrateur est la voix du récit ; les personnages appartiennent à l’histoire racontée.',caution:'Un « je » narratif ne prouve pas une autobiographie. Une même œuvre peut combiner plusieurs voix.',
      draw(d){chain(d,[['Auteur','autor'],['Narrateur','vypravěč'],['Personnage','postava']],110);d.text(240,62,'Personne réelle  →  voix construite  →  histoire',C.purple,17);d.words(240,254,['Texte original : « Lea zavřela okno. »','Qui écrit ? Qui raconte ? Qui agit ?'],C.ink,17);}
    },
    'l-genres': {
      title:'Trois regards sur la forme d’un texte',caption:'Epika raconte des événements ; lyrika met souvent une perception au premier plan ; drama organise une action pour la scène.',caution:'Ces repères ne sont pas des cases étanches : une ballade peut raconter et exprimer une émotion, et un drame peut être en vers.',
      draw(d){[['Epika','Raconter','événements'],['Lyrika','Exprimer','perception'],['Drama','Faire jouer','répliques']].forEach((rows,i)=>d.box(30+i*150,85,130,130,rows,['#e3edfc','#e7f1e5','#efe7f7'][i]));d.text(240,40,'Repères à combiner avec les indices du texte',C.ink,18);d.text(240,272,'Des formes mixtes sont possibles.',C.purple,20);}
    },
    'l-poesie': {
      title:'Une anaphore rend l’attente sensible',caption:'Dans ces deux vers originaux, Čekám (« j’attends ») revient au début. Cette anaphore peut insister sur l’attente ; son effet dépend aussi du rythme et du contexte.',caution:'Le passage est inventé pour le cours. Nommer un procédé ne remplace pas l’explication de son effet.',
      draw(d){d.rect(39,70,106,42,'#e5dcf5');d.rect(39,146,106,42,'#e5dcf5');d.text(52,99,'Čekám',C.purple,23,'start');d.text(151,99,'u dveří.',C.ink,23,'start');d.text(52,175,'Čekám,',C.purple,23,'start');d.text(151,175,'až ztichne déšť.',C.ink,23,'start');d.line(90,116,90,140,C.purple);d.text(240,235,'Reprise initiale → insistance possible',C.purple,20);d.text(240,278,'Observer → nommer → expliquer l’effet',C.muted,18);}
    },
    'l-moyen-age': {
      title:'Lieu, langue et fonction : des repères distincts',caption:'Kosmas écrit en latin au début du XIIe siècle. La Dalimilova kronika est une chronique en vers tchèques du début du XIVe siècle, d’auteur inconnu.',caution:'Une chronique construit une mémoire et porte un regard ; elle n’est pas un enregistrement neutre de tous les événements.',
      draw(d){d.line(60,120,420,120,C.purple);d.circle(100,120,9,C.blue);d.circle(365,120,9,C.green);d.words(110,48,['Début du XIIe','Kosmas'],C.blue,20);d.words(353,48,['Début du XIVe','Dalimil'],C.green,20);d.words(110,176,['Latin','chronique de Bohême'],C.ink,17);d.words(353,176,['Vers tchèques','auteur inconnu'],C.ink,17);d.text(240,282,'Confronter les faits et les perspectives',C.purple,19);}
    },
    'l-humanisme-baroque': {
      title:'L’allégorie : deux niveaux reliés',caption:'Dans l’exemple original du cours, le voyage et les masques forment un premier récit concret. Ils peuvent soutenir une interrogation sur les apparences et la sincérité.',caution:'La correspondance doit être défendue par les détails et l’ensemble du texte ; tout objet n’est pas automatiquement un symbole.',
      draw(d){d.box(45,60,170,90,['Ville et masques','récit concret']);d.box(265,60,170,90,['Apparences','sens possible'],'#e9e0f5');d.arrow(218,105,262,105);d.box(45,194,390,74,['Indices cohérents dans le texte','→ une lecture défendable'],'#e2f0e8');}
    },
    'l-renouveau': {
      title:'Une langue développe ses usages et ses publics',caption:'Le renouveau national associe outils linguistiques, traductions, presse, théâtre et création. Les travaux sur la langue ouvrent des possibilités de lecture et d’écriture.',caution:'Le tchèque et ses textes existaient déjà ; le schéma ne représente pas une création de la langue ni un rejet des échanges culturels.',
      draw(d){d.box(145,33,190,61,['Langue et vocabulaire']);[['Traductions'],['Presse'],['Théâtre']].forEach((rows,i)=>{d.arrow(240,97,90+i*150,139);d.box(30+i*150,147,120,61,rows);});[90,240,390].forEach(x=>d.arrow(x,211,240,249));d.box(130,259,220,49,['Lecteurs et publics'],'#e6dff3');}
    },
    'l-romantisme': {
      title:'Observer un contraste',caption:'Un paysage printanier lumineux et une voix marquée par la perte peuvent se répondre par contraste. Máj (1836) est un repère pour étudier ces tensions.',caution:'L’exemple est inventé. Un paysage n’a pas un sens symbolique unique et les paroles d’un personnage ne sont pas automatiquement celles de l’auteur.',
      draw(d){d.circle(105,85,24,C.orange);d.add('path',{d:'M35 175 Q110 90 210 175',fill:'#daead6',stroke:C.green,'stroke-width':2});d.box(265,67,175,121,['Voix du texte','perte','séparation'],'#e9e0f5');d.arrow(214,127,262,127,C.purple);d.text(240,237,'Comparer les mots des deux ensembles',C.ink,20);d.text(240,284,'Effet possible : accentuer la séparation',C.purple,18);}
    },
    'l-realisme': {
      title:'Le regard collectif peut être mis en question',caption:'Dans le passage original « Říkali mu líný… », le jugement de paresse est confronté au travail de nuit que le groupe ne voit pas.',caution:'Le contraste invite à discuter un préjugé précis ; il ne prouve pas à lui seul que tout jugement collectif est faux.',
      draw(d){d.box(30,66,190,97,['Le groupe dit :','« paresseux »']);d.box(260,66,190,97,['Le récit montre :','travail de nuit'],'#e1efe6');d.arrow(223,113,257,113,C.purple);d.text(240,218,'Opinion ≠ totalité des faits',C.purple,22);d.words(240,270,['Observer le milieu, la voix et les détails','pour expliquer l’ironie ou la critique.'],C.ink,17);}
    },
    'l-modernites': {
      title:'Prague plurilingue : préciser la langue d’écriture',caption:'Le contexte culturel de Prague rassemble plusieurs langues. Franz Kafka appartient à ce contexte comme écrivain de langue allemande.',caution:'Lieu, langue et appartenance culturelle sont des dimensions différentes ; ce schéma ne classe pas tous les auteurs dans des groupes exclusifs.',
      draw(d){d.box(145,27,190,55,['Prague : contexte']);[['Tchèque'],['Allemand'],['Autres langues']].forEach((rows,i)=>{d.arrow(240,85,90+i*150,124);d.box(30+i*150,132,120,64,rows);});d.arrow(240,199,240,238);d.box(135,248,210,54,['Kafka : allemand'],'#e8def4');}
    },
    'l-entre-deux-guerres': {
      title:'Le conflit se construit dans les répliques',caption:'Une chercheuse veut suspendre une invention dangereuse ; un directeur veut la vendre. Leurs objectifs, arguments et moyens d’action font avancer la scène.',caution:'La scène est un exemple original, pas une citation de Čapek. Une invention fictive permet d’interroger un problème humain.',
      draw(d){d.box(28,54,190,112,['Chercheuse','prévenir le danger','demande une pause']);d.box(262,54,190,112,['Directeur','vendre au plus vite','exige une décision'],'#efe4d8');d.arrow(220,100,259,100,C.purple);d.text(240,220,'Quelles paroles modifient le rapport de force ?',C.purple,17);d.text(240,279,'Objectif → argument → action',C.ink,22);}
    },
    'l-memoire': {
      title:'Temps de l’événement et temps du récit',caption:'Tehdy (« alors ») renvoie à l’expérience passée. Dnes (« aujourd’hui ») marque le regard rétrospectif du narrateur qui la réinterprète.',caution:'Le moment de publication constitue encore un autre repère. Une fiction et un témoignage ne promettent pas la même relation aux faits.',
      draw(d){d.line(60,138,420,138,C.purple);d.circle(110,138,9,C.blue);d.circle(370,138,9,C.green);d.words(110,59,['Tehdy : alors','expérience'],C.blue,20);d.words(370,59,['Dnes : aujourd’hui','interprétation'],C.green,20);d.arrow(355,173,127,173,C.purple);d.text(240,215,'Un regard présent sur une scène passée',C.purple,18);d.text(240,281,'Événement ≠ narration ≠ publication',C.ink,20);}
    },
    'l-samizdat': {
      title:'Un texte peut passer par plusieurs circuits',caption:'Sous la censure, édition officielle, copies de samizdat et publication en exil sont des circuits différents qui peuvent communiquer. Après 1989, de nouvelles conditions de publication s’ouvrent.',caution:'Un parcours éditorial ne remplace pas l’analyse d’une œuvre. La littérature après 1989 ne se réduit ni au samizdat ni à une seule voix.',
      draw(d){[['Officiel','circuit autorisé'],['Samizdat','copies locales'],['Exil','édition étrangère']].forEach((rows,i)=>d.box(25+i*153,55,133,86,rows));d.line(90,159,390,159,C.purple,{'stroke-dasharray':'6 4'});d.text(240,187,'Circulations possibles entre ces espaces',C.purple,16);d.arrow(240,194,240,226);d.box(55,239,370,62,['Après 1989 : publications et voix diverses'],'#e5efe4');}
    }
  };
  const chapterIds=Object.freeze(Object.keys(definitions));
  function supports(id) {return Object.hasOwn(definitions,id);}
  function describe(key) {return state.get(key)|| (definitions[key] ? `${definitions[key].title}. ${definitions[key].caption} ${definitions[key].caution}` : '');}
  function render(id) {
    const def=definitions[id];if(!def)return null;
    const description=`${def.caption} ${def.caution}`,d=drawing(def.title,description,true);def.draw(d);
    return {title:def.title,svg:d.svg.outerHTML,caption:def.caption,description,caution:def.caution,readout:'',controls:[]};
  }
  function create(chapter,{key=chapter.id}={}) {
    const def=definitions[chapter.id];if(!def)return null;
    const figure=document.createElement('figure');figure.className='learning-visual subject-visual foundation-visual';
    const title=document.createElement('h4');title.className='visual-heading';title.textContent=def.title;
    const drawingApi=drawing(def.title,`${def.caption} ${def.caution}`);def.draw(drawingApi);
    const canvas=document.createElement('div');canvas.className='visual-canvas';canvas.append(drawingApi.svg);
    const caption=document.createElement('figcaption');caption.className='visual-insight';caption.textContent=def.caption;
    const caution=document.createElement('p');caution.className='visual-caption';caution.textContent=def.caution;
    figure.append(title,canvas,caption,caution);state.set(key,`${def.title}. ${def.caption} ${def.caution}`);return figure;
  }
  root.GymFoundationVisuals={chapterIds,supports,create,describe,calculate,render};
})(globalThis);
