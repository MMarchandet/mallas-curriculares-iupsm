// Datos de las mallas curriculares (paleta, notas comunes y carreras).
const PAL = {
  teal:{m:"#0E7C66",t:"#E3F4EE"}, green:{m:"#4E8A1D",t:"#EFF6E3"}, pink:{m:"#C2417A",t:"#FBE9F1"},
  orange:{m:"#D06A1E",t:"#FBEEDF"}, blue:{m:"#1D6FB8",t:"#E7F1FA"}, yellow:{m:"#A87A0A",t:"#FBF3DC"},
  purple:{m:"#6D5BD0",t:"#EEEBFB"}, navy:{m:"#1F3A5F",t:"#E8EEF5"}, gray:{m:"#6B7280",t:"#F0F1F3"}
};
const ROMAN = ["I","II","III","IV","V","VI","VII","VIII","IX","X"];
const COMMON_NOTES = [
  "<b>S/P</b>: sin prelación. <b>UC</b> en la prelación: unidades de crédito aprobadas requeridas. <b>*</b>: cada extensión asigna la prelación de las electivas según la materia que dicte.",
  "El Taller de Inducción al Servicio Comunitario y las etapas del Proyecto de Servicio Comunitario no otorgan UC."
];

const CAREERS = {
sis: {
 title:"Ingeniería de Sistemas", plan:"Plan de estudios 2012-1 (código 47)", pref:"47", color:"pink", total:189,
 areas:{ bas:["Ciencias básicas (matemática y física)","teal"], prog:["Lógica y programación","green"], sis:["Ingeniería de sistemas","pink"], hard:["Computación y hardware","orange"], ger:["Formación gerencial","blue"], int:["Formación integral","yellow"], ele:["Electivas","purple"], prac:["Prácticas profesionales","navy"], soc:["Extensión social (servicio comunitario)","gray"] },
 notes:[
  "<b>4700006</b> Taller de inducción al servicio comunitario: a partir de la décima semana del sexto semestre; no otorga UC y exige 97 UC aprobadas.",
  "Metodología de la Investigación II exige además 97 UC aprobadas; Ética y Deontología Profesional y el Proyecto de investigación exigen 155 UC aprobadas.",
  "La pasantía dura veinte (20) horas semanales y exige el noveno semestre aprobado y 175 UC."
 ],
 sem:[
 [
  {c:"4701141",n:"Matemática I",ht:3,hp:2,hl:0,uc:4,a:"bas",p:[]},
  {c:"4701131",n:"Álgebra I",ht:2,hp:2,hl:0,uc:3,a:"bas",p:[]},
  {c:"4705121",n:"Introducción a la computación",ht:1,hp:2,hl:0,uc:2,a:"prog",p:[]},
  {c:"4704121",n:"Intro. a la ing. de sistemas",ht:1,hp:2,hl:0,uc:2,a:"sis",p:[]},
  {c:"4701121",n:"Lenguaje y comunicación",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4703121",n:"Metodología de la investigación I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4702121",n:"Actividad de orientación",ht:0,hp:4,hl:0,uc:2,a:"int",p:[]},
  {c:"4702111",n:"Educación física y deportes I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4701111",n:"Act. de formación cultural I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4701242",n:"Matemática II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4701141"]},
  {c:"4701232",n:"Álgebra lineal",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4701131","4701141"]},
  {c:"4702232",n:"Física I",ht:2,hp:3,hl:0,uc:3,a:"bas",p:["4701141"]},
  {c:"4701222",n:"Lenguaje de programación I",ht:1,hp:3,hl:0,uc:2,a:"prog",p:["4704121","4705121"]},
  {c:"4703222",n:"Introd. a la administración",ht:1,hp:2,hl:0,uc:2,a:"ger",p:[]},
  {c:"4702222",n:"Economía general",ht:2,hp:0,hl:0,uc:2,a:"ger",p:[]},
  {c:"4701122",n:"Inglés I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4702112",n:"Educ., salud física y deportes II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4701112",n:"Act. de formación cultural II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4701243",n:"Matemática III",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4701242"]},
  {c:"4702243",n:"Física II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4702232","4701242"]},
  {c:"4701323",n:"Lenguaje de programación II",ht:1,hp:3,hl:0,uc:2,a:"prog",p:["4701222"]},
  {c:"4701333",n:"Teoría de sistemas",ht:2,hp:2,hl:0,uc:3,a:"sis",p:["4704121"]},
  {c:"4701233",n:"Contabilidad I",ht:2,hp:3,hl:0,uc:3,a:"ger",p:[]},
  {c:"4701223",n:"Inglés II",ht:1,hp:2,hl:0,uc:2,a:"int",p:["4701122"]}
 ],
 [
  {c:"4701244",n:"Matemática IV",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4701243"]},
  {c:"4702334",n:"Estadística I",ht:2,hp:3,hl:0,uc:3,a:"bas",p:["4701242"]},
  {c:"4703334",n:"Estructuras discretas y grafos",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4701242","4701323"]},
  {c:"4701224",n:"Laboratorio de física",ht:1,hp:0,hl:3,uc:2,a:"bas",p:["4702243"]},
  {c:"4701324",n:"Lenguaje de programación III",ht:1,hp:3,hl:0,uc:2,a:"prog",p:["4701323"]},
  {c:"4701234",n:"Contabilidad II",ht:2,hp:2,hl:0,uc:3,a:"ger",p:["4701233"]},
  {c:"4701334",n:"Electiva I",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"*"}
 ],
 [
  {c:"4706335",n:"Programación numérica",ht:2,hp:2,hl:0,uc:3,a:"prog",p:["4701324","4701244"]},
  {c:"4705335",n:"Estructura de datos",ht:2,hp:3,hl:0,uc:3,a:"prog",p:["4701324"]},
  {c:"4702335",n:"Estadística II",ht:2,hp:3,hl:0,uc:3,a:"bas",p:["4702334"]},
  {c:"4703335",n:"Análisis y diseño de sistemas",ht:2,hp:2,hl:0,uc:3,a:"sis",p:["4701333"]},
  {c:"4704335",n:"Base de datos",ht:2,hp:2,hl:0,uc:3,a:"sis",p:["4701324","4703334"]},
  {c:"4701325",n:"Teoría de la organización",ht:2,hp:0,hl:0,uc:2,a:"ger",p:["4703222","4701333"]},
  {c:"4701335",n:"Electiva II",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"*"}
 ],
 [
  {c:"4703336",n:"Programación no numérica I",ht:2,hp:2,hl:0,uc:3,a:"prog",p:["4706335"]},
  {c:"4701326",n:"Teoría de la información",ht:2,hp:1,hl:0,uc:2,a:"sis",p:["4703335","4704335"]},
  {c:"4702336",n:"Sistemas operativos I",ht:2,hp:2,hl:0,uc:3,a:"hard",p:["4703335"]},
  {c:"4701226",n:"Organización del computador",ht:1,hp:2,hl:0,uc:2,a:"hard",p:["4701324"]},
  {c:"4702236",n:"Sistemas eléctricos",ht:1,hp:2,hl:3,uc:3,a:"hard",p:["4701224"]},
  {c:"4702326",n:"Ingeniería económica",ht:1,hp:2,hl:0,uc:2,a:"ger",p:["4701244","4702222"]},
  {c:"4701236",n:"Metodología de la investigación II",ht:2,hp:2,hl:0,uc:3,a:"int",p:["4703121"],px:"97 UC"},
  {c:"4701336",n:"Electiva III",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"*"},
  {c:"4700006",n:"Taller de inducción al servicio comunitario",ht:0,hp:0,hl:0,uc:0,a:"soc",p:[],px:"10ª semana del VI sem. / 97 UC"}
 ],
 [
  {c:"4703337",n:"Programación no numérica II",ht:2,hp:2,hl:0,uc:3,a:"prog",p:["4703336"]},
  {c:"4701327",n:"Sistemas I",ht:1,hp:2,hl:0,uc:2,a:"sis",p:["4703335","4703336"]},
  {c:"4702337",n:"Planificación de sistemas",ht:2,hp:2,hl:0,uc:3,a:"sis",p:["4703335","4704335"]},
  {c:"4704337",n:"Investigación de operaciones I",ht:2,hp:2,hl:0,uc:3,a:"sis",p:["4701244","4702335"]},
  {c:"4705337",n:"Sistemas operativos II",ht:2,hp:2,hl:0,uc:3,a:"hard",p:["4702336"]},
  {c:"4703347",n:"Electrónica digital",ht:2,hp:2,hl:3,uc:4,a:"hard",p:["4701226","4702236"]},
  {c:"4701337",n:"Electiva IV",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"*"},
  {c:"4700007",n:"Proyecto de servicio comunitario",ht:0,hp:0,hl:0,uc:0,a:"soc",p:["4700006"]}
 ],
 [
  {c:"4702338",n:"Sistemas II",ht:2,hp:3,hl:0,uc:3,a:"sis",p:["4701327"]},
  {c:"4703338",n:"Sistema de información",ht:2,hp:2,hl:0,uc:3,a:"sis",p:["4701326"]},
  {c:"4704338",n:"Investigación de operaciones II",ht:2,hp:2,hl:0,uc:3,a:"sis",p:["4704337"]},
  {c:"4701328",n:"Simulación digital",ht:1,hp:2,hl:0,uc:2,a:"hard",p:["4703347"]},
  {c:"4702328",n:"Sist. y proc. administrativos",ht:2,hp:0,hl:0,uc:2,a:"ger",p:["4701325"]},
  {c:"4701338",n:"Electiva V",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"*"},
  {c:"4700008",n:"Proyecto de servicio comunitario (cont.)",ht:0,hp:0,hl:0,uc:0,a:"soc",p:["4700007"]}
 ],
 [
  {c:"4703339",n:"Optimización de sist. y funciones",ht:2,hp:2,hl:0,uc:3,a:"sis",p:["4704338"]},
  {c:"4704339",n:"Auditoría y evaluación de sist.",ht:2,hp:2,hl:0,uc:3,a:"sis",p:["4702338"]},
  {c:"4702329",n:"Administración de sist. de infor.",ht:2,hp:0,hl:0,uc:2,a:"sis",p:["4703338"]},
  {c:"4702339",n:"Diseño y evaluación de proyectos",ht:2,hp:2,hl:0,uc:3,a:"ger",p:["4704338"]},
  {c:"4701449",n:"Proyecto de investigación",ht:2,hp:6,hl:0,uc:4,a:"prac",p:[],px:"VIII sem. aprobado / 155 UC"},
  {c:"4701329",n:"Ética y deontología profesional",ht:2,hp:0,hl:0,uc:2,a:"int",p:[],px:"155 UC"},
  {c:"4701339",n:"Electiva VI",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"*"}
 ],
 [
  {c:"4714810",n:"Pasantía",ht:0,hp:20,hl:0,uc:8,a:"prac",p:[],px:"IX aprobado / 175 UC"},
  {c:"4714610",n:"Trabajo de grado",ht:2,hp:12,hl:0,uc:6,a:"prac",p:["4701449"]}
 ]]
},
arq: {
 title:"Arquitectura", plan:"Plan de estudios 2012-1 (código 41)", pref:"41", color:"orange", total:173,
 areas:{ dis:["Talleres de diseño y urbanismo","pink"], tec:["Tecnología, estructuras y construcción","orange"], hist:["Historia, teoría y patrimonio","blue"], exp:["Expresión gráfica y computación","green"], bas:["Ciencias básicas","teal"], int:["Formación integral","yellow"], ele:["Electivas","purple"], prac:["Prácticas profesionales y trabajo de grado","navy"], soc:["Extensión social (servicio comunitario)","gray"] },
 notes:[
  "<b>4100006</b>: primera etapa (inducción) del servicio comunitario, requiere hasta el 5.º semestre aprobado y 99 UC. <b>4100007/4100008</b>: ejecución del proyecto.",
  "Taller de Diseño IX (Trabajo de Grado I) exige hasta el 8.º semestre aprobado y 154 UC; Taller de Diseño X exige además 167 UC.",
  "Total de horas de la carrera: 4860 HC."
 ],
 sem:[
 [
  {c:"4101271",n:"Taller de diseño I (integral)",ht:4,hp:9,hl:0,uc:7,a:"dis",p:[]},
  {c:"4101141",n:"Matemáticas I",ht:3,hp:2,hl:0,uc:4,a:"bas",p:[]},
  {c:"4101121",n:"Lenguaje y comunicación",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4103121",n:"Metodología de la investigación I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4102121",n:"Actividad de orientación",ht:0,hp:4,hl:0,uc:2,a:"int",p:[]},
  {c:"4101111",n:"Act. de formación cultural I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4102111",n:"Educación salud física y deportes I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4101252",n:"Taller de diseño II",ht:2,hp:7,hl:0,uc:5,a:"dis",p:["4101271"]},
  {c:"4101232",n:"Geometría descriptiva",ht:1,hp:4,hl:0,uc:3,a:"exp",p:["4101271"]},
  {c:"4102232",n:"Dibujo",ht:2,hp:2,hl:0,uc:3,a:"exp",p:["4101271"]},
  {c:"4101242",n:"Matemáticas II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4101141"]},
  {c:"4101122",n:"Inglés I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4101112",n:"Act. de formación cultural II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4102112",n:"Educación salud física y deportes II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4101253",n:"Taller de diseño III",ht:2,hp:7,hl:0,uc:5,a:"dis",p:["4102232","4101252","4101232"]},
  {c:"4102233",n:"Teoría de la forma",ht:3,hp:0,hl:0,uc:3,a:"hist",p:["4101252","4102232"]},
  {c:"4101233",n:"Estructuras I",ht:2,hp:3,hl:0,uc:3,a:"tec",p:["4101242"]},
  {c:"4101243",n:"Matemáticas III",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4101242"]},
  {c:"4101223",n:"Inglés II",ht:1,hp:2,hl:0,uc:2,a:"int",p:["4101122"]},
  {c:"4101333",n:"Electiva I",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"38 UC"}
 ],
 [
  {c:"4101354",n:"Taller de diseño IV",ht:2,hp:7,hl:0,uc:5,a:"dis",p:["4101233","4101253"]},
  {c:"4102334",n:"Historia de la arquitectura I",ht:3,hp:0,hl:0,uc:3,a:"hist",p:["4102233"]},
  {c:"4103334",n:"Estructuras II",ht:2,hp:3,hl:0,uc:3,a:"tec",p:["4101233"]},
  {c:"4104334",n:"Construcción I",ht:2,hp:3,hl:0,uc:3,a:"tec",p:["4101233"]},
  {c:"4101324",n:"Acondicionamiento ambiental",ht:2,hp:0,hl:0,uc:2,a:"tec",p:["4101252"]},
  {c:"4101224",n:"Informática",ht:1,hp:2,hl:0,uc:2,a:"exp",p:["4101242"]},
  {c:"4101334",n:"Electiva II",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"58 UC"}
 ],
 [
  {c:"4101355",n:"Taller de diseño V",ht:2,hp:7,hl:0,uc:5,a:"dis",p:["4101354","4101324"]},
  {c:"4102335",n:"Historia de la arquitectura II",ht:3,hp:0,hl:0,uc:3,a:"hist",p:["4102334"]},
  {c:"4103335",n:"Construcción II",ht:2,hp:3,hl:0,uc:3,a:"tec",p:["4104334"]},
  {c:"4104335",n:"Estructuras III",ht:2,hp:3,hl:0,uc:3,a:"tec",p:["4101243","4103334"]},
  {c:"4101235",n:"Arquitectura e impacto ambiental",ht:3,hp:0,hl:0,uc:3,a:"tec",p:["4101324"]},
  {c:"4101335",n:"Electiva III",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"79 UC"}
 ],
 [
  {c:"4101356",n:"Taller de diseño VI",ht:2,hp:7,hl:0,uc:5,a:"dis",p:["4101355","4103335"]},
  {c:"4102336",n:"Historia de la arquitectura III",ht:3,hp:0,hl:0,uc:3,a:"hist",p:["4102335"]},
  {c:"4103336",n:"Construcción III",ht:2,hp:3,hl:0,uc:3,a:"tec",p:["4103335"]},
  {c:"4104336",n:"Estructuras IV",ht:2,hp:3,hl:0,uc:3,a:"tec",p:["4104335"]},
  {c:"4101236",n:"Metodología de la investigación II",ht:2,hp:2,hl:0,uc:3,a:"int",p:["4103121"],px:"99 UC"},
  {c:"4101336",n:"Electiva IV",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"99 UC"},
  {c:"4100006",n:"Taller de inducción al servicio comunitario",ht:2,hp:2,hl:0,uc:0,a:"soc",p:[],px:"Hasta 5.º sem. aprob. / 99 UC"}
 ],
 [
  {c:"4101357",n:"Taller de diseño VII",ht:2,hp:7,hl:0,uc:5,a:"dis",p:["4101356","4104336"]},
  {c:"4101347",n:"Proyecto de estructuras",ht:2,hp:4,hl:0,uc:4,a:"tec",p:["4101356","4104336"]},
  {c:"4103337",n:"Urbanismo",ht:2,hp:2,hl:0,uc:3,a:"dis",p:["4101355"]},
  {c:"4102337",n:"Historia de la arquitectura IV",ht:3,hp:0,hl:0,uc:3,a:"hist",p:["4102336"]},
  {c:"4101437",n:"Pasantías I",ht:0,hp:6,hl:0,uc:3,a:"prac",p:["4101356"],px:"119 UC"},
  {c:"4101337",n:"Electiva V",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"119 UC"},
  {c:"4100007",n:"Proyecto de servicio comunitario",ht:2,hp:2,hl:0,uc:0,a:"soc",p:["4100006"],px:"119 UC"}
 ],
 [
  {c:"4101358",n:"Taller de diseño VIII",ht:2,hp:7,hl:0,uc:5,a:"dis",p:["4101357","4103337"]},
  {c:"4101438",n:"Conservación y restauración de monumentos",ht:3,hp:0,hl:0,uc:3,a:"hist",p:["4101357","4101235","4102337"]},
  {c:"4102338",n:"Historia de la tecnología",ht:3,hp:0,hl:0,uc:3,a:"hist",p:["4102337","4101357"]},
  {c:"4101338",n:"Electiva VI",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"140 UC"},
  {c:"4100008",n:"Proyecto de servicio comunitario (cont.)",ht:4,hp:0,hl:0,uc:0,a:"soc",p:["4100007"]}
 ],
 [
  {c:"4101379",n:"Taller de diseño IX (Trab. de grado I)",ht:2,hp:10,hl:0,uc:7,a:"prac",p:[],px:"Hasta 8.º sem. aprob. / 154 UC"},
  {c:"4102339",n:"Ética y deontología profesional",ht:3,hp:0,hl:0,uc:3,a:"int",p:[],px:"154 UC"},
  {c:"4101339",n:"Electiva VII",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"154 UC"}
 ],
 [
  {c:"4113610",n:"Taller de diseño X (Trabajo de grado II)",ht:2,hp:12,hl:0,uc:6,a:"prac",p:["4101379"],px:"167 UC"}
 ]]
},
civ: {
 title:"Ingeniería Civil", plan:"Plan de estudios 2012-1 (código 42)", pref:"42", color:"blue", total:190,
 areas:{ bas:["Ciencias básicas","teal"], est:["Estructuras y concreto","pink"], hid:["Vías, hidráulica, suelos y topografía","orange"], ges:["Construcción y gestión de obras","blue"], graf:["Expresión gráfica y computación","green"], int:["Formación integral","yellow"], ele:["Electivas","purple"], prac:["Prácticas profesionales y trabajo de grado","navy"], soc:["Extensión social (servicio comunitario)","gray"] },
 notes:[
  "<b>4200006</b>: inducción del servicio comunitario, requiere hasta el 5.º semestre aprobado y 100 UC. <b>4200007/4200008</b>: ejecución del proyecto.",
  "Proyecto de Investigación exige hasta el 8.º semestre aprobado y 161 UC. Trabajo de Grado y Pasantía exigen 176 UC.",
  "Total de horas de la carrera: 5526 HC."
 ],
 sem:[
 [
  {c:"4201141",n:"Matemáticas I",ht:3,hp:2,hl:0,uc:4,a:"bas",p:[]},
  {c:"4201131",n:"Química",ht:2,hp:2,hl:3,uc:3,a:"bas",p:[]},
  {c:"4201221",n:"Introducción a la ingeniería civil",ht:1,hp:2,hl:0,uc:2,a:"ges",p:[]},
  {c:"4201121",n:"Lenguaje y comunicación",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4203121",n:"Metodología de la investigación I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4202121",n:"Actividad de orientación",ht:0,hp:4,hl:0,uc:2,a:"int",p:[]},
  {c:"4201111",n:"Act. de formación cultural I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4202111",n:"Educación salud física y deportes I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4201242",n:"Matemáticas II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4201141"]},
  {c:"4201232",n:"Álgebra lineal",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4201141"]},
  {c:"4202232",n:"Física I",ht:2,hp:3,hl:0,uc:3,a:"bas",p:["4201141"]},
  {c:"4204232",n:"Dibujo",ht:2,hp:2,hl:0,uc:3,a:"graf",p:[]},
  {c:"4203232",n:"Geometría descriptiva",ht:1,hp:4,hl:0,uc:3,a:"graf",p:[],co:["4204232"]},
  {c:"4201122",n:"Inglés I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4201112",n:"Act. de formación cultural II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4202112",n:"Educación salud física y deportes II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4201243",n:"Matemáticas III",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4201232","4201242"]},
  {c:"4202243",n:"Física II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4202232","4201242"]},
  {c:"4201133",n:"Estadística",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4201242"]},
  {c:"4201333",n:"Mecánica estática",ht:2,hp:3,hl:0,uc:3,a:"est",p:["4202232","4201242"]},
  {c:"4201233",n:"Informática",ht:2,hp:0,hl:2,uc:3,a:"graf",p:["4201232","4201242"]},
  {c:"4201323",n:"Dibujo de proyectos",ht:1,hp:3,hl:0,uc:2,a:"graf",p:["4203232","4204232"]},
  {c:"4201223",n:"Inglés II",ht:1,hp:2,hl:0,uc:2,a:"int",p:["4201122"]}
 ],
 [
  {c:"4201244",n:"Matemáticas IV",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4201243"]},
  {c:"4201224",n:"Laboratorio de física",ht:1,hp:0,hl:3,uc:2,a:"bas",p:["4202243","4201243"]},
  {c:"4202334",n:"Resistencia de materiales I",ht:2,hp:2,hl:0,uc:3,a:"est",p:["4201333","4201243"]},
  {c:"4201324",n:"Mecánica de fluidos I",ht:1,hp:2,hl:0,uc:2,a:"hid",p:["4201333","4201243"]},
  {c:"4202344",n:"Topografía",ht:2,hp:2,hl:3,uc:4,a:"hid",p:["4201323"]},
  {c:"4201344",n:"Materiales de construcción",ht:2,hp:2,hl:2,uc:4,a:"ges",p:["4201133"]},
  {c:"4202324",n:"Electiva I",ht:2,hp:0,hl:0,uc:2,a:"ele",p:[],px:"58 UC"}
 ],
 [
  {c:"4201345",n:"Resistencia de materiales II",ht:2,hp:4,hl:0,uc:4,a:"est",p:["4202334"]},
  {c:"4203345",n:"Mecánica de suelos",ht:2,hp:2,hl:2,uc:4,a:"hid",p:["4202344","4202334"]},
  {c:"4202345",n:"Mecánica de fluidos II",ht:2,hp:1,hl:3,uc:4,a:"hid",p:["4201324","4201244"]},
  {c:"4202335",n:"Vías de comunicación I",ht:2,hp:2,hl:0,uc:3,a:"hid",p:["4202344"]},
  {c:"4201235",n:"Geología",ht:1,hp:2,hl:2,uc:3,a:"hid",p:["4202344"]},
  {c:"4201335",n:"Electiva II",ht:2,hp:2,hl:0,uc:3,a:"ele",p:[],px:"79 UC"}
 ],
 [
  {c:"4201346",n:"Estructuras I",ht:3,hp:2,hl:0,uc:4,a:"est",p:["4201345"]},
  {c:"4204336",n:"Concreto I",ht:2,hp:3,hl:0,uc:3,a:"est",p:["4201345"]},
  {c:"4203336",n:"Vías de comunicación II",ht:2,hp:3,hl:0,uc:3,a:"hid",p:["4202335"]},
  {c:"4202336",n:"Instalaciones sanitarias",ht:2,hp:3,hl:0,uc:3,a:"hid",p:["4202345","4201323"]},
  {c:"4201326",n:"Administración e inspección de obras",ht:1,hp:3,hl:0,uc:2,a:"ges",p:["4201344"]},
  {c:"4201236",n:"Metodología de la investigación II",ht:2,hp:2,hl:0,uc:3,a:"int",p:["4203121"],px:"100 UC"},
  {c:"4201336",n:"Electiva III",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"100 UC"},
  {c:"4200006",n:"Taller de inducción al servicio comunitario",ht:4,hp:0,hl:0,uc:0,a:"soc",p:[],px:"Hasta 5.º sem. aprob. / 100 UC"}
 ],
 [
  {c:"4201347",n:"Estructuras II",ht:3,hp:2,hl:0,uc:4,a:"est",p:["4201346"]},
  {c:"4201337",n:"Concreto II",ht:2,hp:2,hl:0,uc:3,a:"est",p:["4204336"]},
  {c:"4202347",n:"Pavimentos",ht:3,hp:2,hl:0,uc:4,a:"hid",p:["4203345","4203336"]},
  {c:"4202337",n:"Hidrología",ht:2,hp:2,hl:0,uc:3,a:"hid",p:["4202345"]},
  {c:"4201227",n:"Construcción",ht:1,hp:3,hl:0,uc:2,a:"ges",p:["4201326"]},
  {c:"4203337",n:"Mantenimiento",ht:2,hp:3,hl:0,uc:3,a:"ges",p:["4201133","4201326"]},
  {c:"4201327",n:"Electiva IV",ht:1,hp:2,hl:0,uc:2,a:"ele",p:[],px:"121 UC"},
  {c:"4200007",n:"Proyecto de servicio comunitario",ht:4,hp:0,hl:0,uc:0,a:"soc",p:["4200006"],px:"121 UC"}
 ],
 [
  {c:"4201348",n:"Fundaciones y muros",ht:3,hp:2,hl:0,uc:4,a:"est",p:["4201337","4203345"]},
  {c:"4202328",n:"Concreto pretensado",ht:1,hp:2,hl:0,uc:2,a:"est",p:["4201347","4201337"]},
  {c:"4203348",n:"Proyecto de estructura acero y madera",ht:2,hp:4,hl:0,uc:4,a:"est",p:["4201347"]},
  {c:"4202348",n:"Acueductos, cloacas y drenajes",ht:2,hp:4,hl:0,uc:4,a:"hid",p:["4202345"]},
  {c:"4201338",n:"Técnicas de construcción",ht:2,hp:2,hl:0,uc:3,a:"ges",p:["4201227"]},
  {c:"4201328",n:"Electiva V",ht:1,hp:2,hl:0,uc:2,a:"ele",p:[],px:"142 UC"},
  {c:"4200008",n:"Proyecto de servicio comunitario (cont.)",ht:4,hp:0,hl:0,uc:0,a:"soc",p:["4200007"]}
 ],
 [
  {c:"4201239",n:"Puentes",ht:2,hp:2,hl:0,uc:3,a:"est",p:["4201348","4202328"]},
  {c:"4201329",n:"Higiene y seguridad industrial",ht:1,hp:2,hl:0,uc:2,a:"ges",p:[],px:"161 UC"},
  {c:"4201449",n:"Proyecto de investigación",ht:2,hp:6,hl:0,uc:4,a:"prac",p:[],px:"Hasta 8.º sem. aprob. / 161 UC"},
  {c:"4202339",n:"Ética y deontología profesional",ht:3,hp:0,hl:0,uc:3,a:"int",p:[],px:"161 UC"},
  {c:"4201339",n:"Electiva VI",ht:2,hp:2,hl:0,uc:3,a:"ele",p:[],px:"161 UC"}
 ],
 [
  {c:"4214810",n:"Pasantía",ht:0,hp:20,hl:0,uc:8,a:"prac",p:[],px:"176 UC"},
  {c:"4214610",n:"Trabajo de grado",ht:2,hp:12,hl:0,uc:6,a:"prac",p:[],px:"176 UC"}
 ]]
},
ele: {
 title:"Ingeniería Eléctrica", plan:"Plan de estudios 2012-1 (código 43)", pref:"43", color:"teal", total:183,
 areas:{ bas:["Ciencias básicas","teal"], cir:["Circuitos, electrónica y control","pink"], pot:["Potencia y máquinas eléctricas","orange"], comp:["Computación y dibujo","green"], int:["Formación integral","yellow"], ele:["Electivas","purple"], prac:["Prácticas profesionales y trabajo de grado","navy"], soc:["Extensión social (servicio comunitario)","gray"] },
 notes:[
  "<b>4300006</b>: inducción del servicio comunitario, requiere hasta el 5.º semestre aprobado y 92 UC. <b>4300007/4300008</b>: ejecución del proyecto.",
  "Proyecto de Investigación exige hasta el 8.º semestre aprobado y 150 UC. Trabajo de Grado y Pasantía exigen 169 UC.",
  "Total de horas de la carrera: 5400 HC."
 ],
 sem:[
 [
  {c:"4301141",n:"Matemáticas I",ht:3,hp:2,hl:0,uc:4,a:"bas",p:[]},
  {c:"4301241",n:"Química",ht:2,hp:2,hl:3,uc:4,a:"bas",p:[]},
  {c:"4301221",n:"Introducción a la ingeniería eléctrica",ht:1,hp:2,hl:0,uc:2,a:"cir",p:[]},
  {c:"4301121",n:"Lenguaje y comunicación",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4303121",n:"Metodología de la investigación I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4302121",n:"Actividad de orientación",ht:0,hp:4,hl:0,uc:2,a:"int",p:[]},
  {c:"4301111",n:"Act. de formación cultural I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4302111",n:"Educación salud física y deportes I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4301242",n:"Matemáticas II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4301141"]},
  {c:"4301232",n:"Álgebra lineal",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4301141"]},
  {c:"4302232",n:"Física I",ht:2,hp:3,hl:0,uc:3,a:"bas",p:["4301141"]},
  {c:"4301122",n:"Inglés I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4301112",n:"Act. de formación cultural II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4302112",n:"Educación salud física y deportes II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4301243",n:"Matemáticas III",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4301242"]},
  {c:"4302243",n:"Física II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4302232","4301242"]},
  {c:"4302233",n:"Geometría analítica",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4301242"]},
  {c:"4301233",n:"Dibujo",ht:2,hp:2,hl:0,uc:3,a:"comp",p:[]},
  {c:"4301223",n:"Informática",ht:1,hp:2,hl:0,uc:2,a:"comp",p:["4301242"]},
  {c:"4302223",n:"Inglés II",ht:1,hp:2,hl:0,uc:2,a:"int",p:["4301122"]}
 ],
 [
  {c:"4301244",n:"Matemáticas IV",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4301243"]},
  {c:"4301224",n:"Laboratorio de física",ht:1,hp:0,hl:3,uc:2,a:"bas",p:["4302243"]},
  {c:"4301354",n:"Circuitos eléctricos I",ht:3,hp:2,hl:3,uc:5,a:"cir",p:["4302243"]},
  {c:"4302244",n:"Programación",ht:2,hp:2,hl:2,uc:4,a:"comp",p:["4301223"]},
  {c:"4302334",n:"Estadística",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4301242"]},
  {c:"4301334",n:"Electiva I",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"50 UC"}
 ],
 [
  {c:"4301355",n:"Circuitos eléctricos II",ht:3,hp:2,hl:3,uc:5,a:"cir",p:["4301354"]},
  {c:"4301245",n:"Electrónica",ht:2,hp:3,hl:3,uc:4,a:"cir",p:["4301354"]},
  {c:"4302335",n:"Teoría electromagnética",ht:2,hp:2,hl:0,uc:3,a:"cir",p:["4301354","4301244"]},
  {c:"4303335",n:"Análisis numérico",ht:2,hp:2,hl:0,uc:3,a:"comp",p:["4302244","4301244"]},
  {c:"4301235",n:"Termodinámica y máquinas térmicas",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4301241","4301224"]},
  {c:"4301335",n:"Electiva II",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"71 UC"}
 ],
 [
  {c:"4301346",n:"Mediciones eléctricas",ht:2,hp:2,hl:2,uc:4,a:"cir",p:["4301355"]},
  {c:"4303336",n:"Máquinas eléctricas I",ht:1,hp:2,hl:2,uc:3,a:"pot",p:["4301355"]},
  {c:"4302346",n:"Teoría de control",ht:2,hp:2,hl:3,uc:4,a:"cir",p:["4302335"]},
  {c:"4302336",n:"Comunicaciones",ht:2,hp:1,hl:2,uc:3,a:"cir",p:["4302335"]},
  {c:"4301236",n:"Metodología de la investigación II",ht:2,hp:2,hl:0,uc:3,a:"int",p:["4303121"],px:"92 UC"},
  {c:"4301336",n:"Electiva III",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"92 UC"},
  {c:"4300006",n:"Taller de inducción al servicio comunitario",ht:4,hp:0,hl:0,uc:0,a:"soc",p:[],px:"Hasta 5.º sem. aprob. / 92 UC"}
 ],
 [
  {c:"4301347",n:"Electrónica industrial",ht:2,hp:2,hl:3,uc:4,a:"cir",p:["4301245"]},
  {c:"4302347",n:"Circuitos digitales y microprocesadores",ht:2,hp:2,hl:3,uc:4,a:"cir",p:["4301245"]},
  {c:"4302337",n:"Transmisión de energía eléctrica I",ht:2,hp:2,hl:0,uc:3,a:"pot",p:["4303336"]},
  {c:"4303337",n:"Máquinas eléctricas II",ht:1,hp:2,hl:2,uc:3,a:"pot",p:["4303336","4302335"]},
  {c:"4301327",n:"Tecnología eléctrica",ht:1,hp:3,hl:0,uc:2,a:"cir",p:["4303336","4302336"]},
  {c:"4301337",n:"Electiva IV",ht:2,hp:2,hl:0,uc:3,a:"ele",p:[],px:"112 UC"},
  {c:"4300007",n:"Proyecto de servicio comunitario",ht:4,hp:0,hl:0,uc:0,a:"soc",p:["4300006"],px:"112 UC"}
 ],
 [
  {c:"4301328",n:"Análisis de sistemas de potencia I",ht:1,hp:3,hl:0,uc:2,a:"pot",p:["4302337","4303337"]},
  {c:"4302338",n:"Máquinas eléctricas III",ht:1,hp:2,hl:2,uc:3,a:"pot",p:["4303337"]},
  {c:"4303338",n:"Transmisión de energía eléctrica II",ht:2,hp:2,hl:0,uc:3,a:"pot",p:["4302337"]},
  {c:"4304338",n:"Plantas eléctricas y subestaciones",ht:2,hp:2,hl:0,uc:3,a:"pot",p:["4303337"]},
  {c:"4305338",n:"Iluminación e instalaciones eléctricas",ht:2,hp:2,hl:0,uc:3,a:"pot",p:["4303337"]},
  {c:"4302328",n:"Ética y deontología profesional",ht:2,hp:0,hl:0,uc:2,a:"int",p:[],px:"131 UC"},
  {c:"4301338",n:"Electiva V",ht:2,hp:2,hl:0,uc:3,a:"ele",p:[],px:"131 UC"},
  {c:"4300008",n:"Proyecto de servicio comunitario (cont.)",ht:4,hp:0,hl:0,uc:0,a:"soc",p:["4300007"]}
 ],
 [
  {c:"4301349",n:"Controles eléctricos",ht:2,hp:3,hl:0,uc:4,a:"pot",p:["4301347"]},
  {c:"4301429",n:"Sistemas de distribución",ht:1,hp:3,hl:0,uc:2,a:"pot",p:["4301328","4304338"]},
  {c:"4302339",n:"Análisis de sistemas de potencia II",ht:1,hp:2,hl:2,uc:3,a:"pot",p:["4303335","4301328"]},
  {c:"4303339",n:"Protección de sistemas eléctricos",ht:1,hp:2,hl:2,uc:3,a:"pot",p:["4301328"]},
  {c:"4301449",n:"Proyecto de investigación",ht:2,hp:6,hl:0,uc:4,a:"prac",p:[],px:"Hasta 8.º sem. aprob. / 150 UC"},
  {c:"4301339",n:"Electiva VI",ht:2,hp:2,hl:0,uc:3,a:"ele",p:[],px:"150 UC"}
 ],
 [
  {c:"4314610",n:"Trabajo de grado",ht:2,hp:12,hl:0,uc:6,a:"prac",p:["4301449"],px:"169 UC"},
  {c:"4314810",n:"Pasantía",ht:0,hp:20,hl:0,uc:8,a:"prac",p:[],px:"169 UC"}
 ]]
},
eln: {
 title:"Ingeniería Electrónica", plan:"Plan de estudios 2012-1 (código 44)", pref:"44", color:"purple", total:184,
 areas:{ bas:["Ciencias básicas","teal"], elc:["Electrónica, señales y comunicaciones","pink"], ctl:["Control, potencia e instrumentación","orange"], comp:["Computación y dibujo","green"], int:["Formación integral","yellow"], ele:["Electivas","purple"], prac:["Prácticas profesionales y trabajo de grado","navy"], soc:["Extensión social (servicio comunitario)","gray"] },
 notes:[
  "<b>4400006</b>: inducción del servicio comunitario, requiere hasta el 5.º semestre aprobado y 91 UC. <b>4400007/4400008</b>: ejecución del proyecto.",
  "Proyecto de Investigación exige hasta el 8.º semestre aprobado y 150 UC. Trabajo de Grado y Pasantía exigen 170 UC.",
  "Total de horas de la carrera: 5328 HC."
 ],
 sem:[
 [
  {c:"4401141",n:"Matemáticas I",ht:3,hp:2,hl:0,uc:4,a:"bas",p:[]},
  {c:"4401241",n:"Química",ht:2,hp:2,hl:3,uc:4,a:"bas",p:[]},
  {c:"4401221",n:"Introducción a la ingeniería electrónica",ht:1,hp:2,hl:0,uc:2,a:"elc",p:[]},
  {c:"4401121",n:"Lenguaje y comunicación",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4403121",n:"Metodología de la investigación I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4402121",n:"Actividad de orientación",ht:0,hp:4,hl:0,uc:2,a:"int",p:[]},
  {c:"4401111",n:"Act. de formación cultural I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4402111",n:"Educación salud física y deportes I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4401242",n:"Matemáticas II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4401141"]},
  {c:"4401232",n:"Álgebra lineal",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4401141"]},
  {c:"4402232",n:"Física I",ht:2,hp:3,hl:0,uc:3,a:"bas",p:["4401141"]},
  {c:"4401122",n:"Inglés I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4401112",n:"Act. de formación cultural II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4402112",n:"Educación salud física y deportes II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4401243",n:"Matemáticas III",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4401242"]},
  {c:"4402243",n:"Física II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4402232","4401242"]},
  {c:"4402233",n:"Geometría analítica",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4401242"]},
  {c:"4401233",n:"Dibujo",ht:2,hp:2,hl:0,uc:3,a:"comp",p:[]},
  {c:"4401223",n:"Informática",ht:1,hp:2,hl:0,uc:2,a:"comp",p:["4401242"]},
  {c:"4402223",n:"Inglés II",ht:1,hp:2,hl:0,uc:2,a:"int",p:["4401122"]}
 ],
 [
  {c:"4401244",n:"Matemáticas IV",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4401243"]},
  {c:"4401224",n:"Laboratorio de física",ht:1,hp:0,hl:3,uc:2,a:"bas",p:["4402243"]},
  {c:"4401354",n:"Circuitos eléctricos I",ht:3,hp:2,hl:3,uc:5,a:"elc",p:["4402243"]},
  {c:"4402244",n:"Programación",ht:2,hp:2,hl:2,uc:4,a:"comp",p:["4401223"]},
  {c:"4402334",n:"Estadística",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4401242"]},
  {c:"4401334",n:"Electiva I",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"50 UC"}
 ],
 [
  {c:"4401245",n:"Electrónica I",ht:2,hp:3,hl:3,uc:4,a:"elc",p:["4401354"]},
  {c:"4401345",n:"Circuitos eléctricos II",ht:3,hp:2,hl:3,uc:4,a:"elc",p:["4401354"]},
  {c:"4402335",n:"Teoría electromagnética",ht:2,hp:2,hl:0,uc:3,a:"elc",p:["4401354","4401244"]},
  {c:"4404335",n:"Análisis de señales",ht:2,hp:2,hl:0,uc:3,a:"elc",p:["4401244","4401354"]},
  {c:"4403335",n:"Análisis numérico",ht:2,hp:2,hl:0,uc:3,a:"comp",p:["4401244","4402244"]},
  {c:"4401335",n:"Electiva II",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"71 UC"}
 ],
 [
  {c:"4401346",n:"Electrónica II",ht:2,hp:2,hl:2,uc:4,a:"elc",p:["4401245"]},
  {c:"4403346",n:"Sistemas digitales I",ht:2,hp:2,hl:3,uc:4,a:"elc",p:["4401245"]},
  {c:"4402346",n:"Mediciones eléctricas",ht:2,hp:2,hl:2,uc:4,a:"ctl",p:["4401345"]},
  {c:"4401336",n:"Comunicaciones",ht:2,hp:1,hl:2,uc:3,a:"elc",p:["4402335","4404335"]},
  {c:"4401236",n:"Metodología de la investigación II",ht:2,hp:2,hl:0,uc:3,a:"int",p:["4403121"],px:"91 UC"},
  {c:"4401326",n:"Electiva III",ht:3,hp:0,hl:0,uc:2,a:"ele",p:[],px:"91 UC"},
  {c:"4400006",n:"Taller de inducción al servicio comunitario",ht:4,hp:0,hl:0,uc:0,a:"soc",p:[],px:"Hasta 5.º sem. aprob. / 91 UC"}
 ],
 [
  {c:"4402347",n:"Electrónica III",ht:2,hp:2,hl:3,uc:4,a:"elc",p:["4401346"]},
  {c:"4401347",n:"Sistemas digitales II",ht:2,hp:2,hl:2,uc:4,a:"elc",p:["4403346"]},
  {c:"4403347",n:"Teoría de control",ht:2,hp:2,hl:2,uc:4,a:"ctl",p:["4404335"]},
  {c:"4402337",n:"Microondas",ht:3,hp:0,hl:0,uc:3,a:"elc",p:["4401336"]},
  {c:"4401327",n:"Laboratorio de comunicaciones y microondas",ht:1,hp:0,hl:3,uc:2,a:"elc",p:["4401336"],co:["4402337"]},
  {c:"4401337",n:"Electiva IV",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"111 UC"},
  {c:"4400007",n:"Proyecto de servicio comunitario",ht:4,hp:0,hl:0,uc:0,a:"soc",p:["4400006"],px:"111 UC"}
 ],
 [
  {c:"4401348",n:"Instrumentación electrónica",ht:2,hp:2,hl:2,uc:4,a:"ctl",p:["4402347"]},
  {c:"4402338",n:"Electrónica de potencia I",ht:2,hp:2,hl:0,uc:3,a:"ctl",p:["4402347"]},
  {c:"4403338",n:"Instrumentación industrial",ht:2,hp:0,hl:3,uc:3,a:"ctl",p:["4403347","4402346"]},
  {c:"4404338",n:"Teoría moderna de control",ht:2,hp:2,hl:0,uc:3,a:"ctl",p:["4403347"]},
  {c:"4405338",n:"Radiación y propagación",ht:2,hp:2,hl:0,uc:3,a:"elc",p:["4402337"]},
  {c:"4401338",n:"Electiva V",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"131 UC"},
  {c:"4400008",n:"Proyecto de servicio comunitario (cont.)",ht:4,hp:0,hl:0,uc:0,a:"soc",p:["4400007"]}
 ],
 [
  {c:"4401349",n:"Electrónica de potencia II",ht:3,hp:2,hl:0,uc:4,a:"ctl",p:["4402338"]},
  {c:"4402329",n:"Proyecto de control",ht:1,hp:0,hl:2,uc:2,a:"ctl",p:["4403338"]},
  {c:"4402339",n:"Control de procesos",ht:2,hp:2,hl:0,uc:3,a:"ctl",p:["4403338","4402329"],nt:"Interpretación: el pensum oficial se cita a sí mismo; se asumió 4402329."},
  {c:"4403329",n:"Laboratorio de electrónica y potencia",ht:1,hp:0,hl:3,uc:2,a:"ctl",p:["4402338"],co:["4401349"]},
  {c:"4401449",n:"Proyecto de investigación",ht:2,hp:6,hl:0,uc:4,a:"prac",p:[],px:"Hasta 8.º sem. aprob. / 150 UC"},
  {c:"4401329",n:"Ética y deontología profesional",ht:2,hp:0,hl:0,uc:2,a:"int",p:[],px:"150 UC"},
  {c:"4401339",n:"Electiva VI",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"150 UC"}
 ],
 [
  {c:"4414610",n:"Trabajo de grado",ht:2,hp:12,hl:0,uc:6,a:"prac",p:[],px:"170 UC"},
  {c:"4414810",n:"Pasantía",ht:0,hp:20,hl:0,uc:8,a:"prac",p:[],px:"170 UC"}
 ]]
},
ind: {
 title:"Ingeniería Industrial", plan:"Plan de estudios 2012-1 (código 45)", pref:"45", color:"green", total:184,
 areas:{ bas:["Ciencias básicas","teal"], prod:["Producción, calidad y operaciones","pink"], mec:["Mecánica, materiales y energía","orange"], ges:["Gestión y economía","blue"], comp:["Computación y dibujo","green"], int:["Formación integral","yellow"], ele:["Electivas","purple"], prac:["Prácticas profesionales y trabajo de grado","navy"], soc:["Extensión social (servicio comunitario)","gray"] },
 notes:[
  "<b>4500006</b>: inducción del servicio comunitario, requiere hasta el 5.º semestre aprobado y 91 UC. <b>4500007/4500008</b>: ejecución del proyecto.",
  "Proyecto de Investigación exige hasta el 8.º semestre aprobado y 151 UC. Trabajo de Grado y Pasantía exigen 170 UC.",
  "Total de horas de la carrera: 5202 HC."
 ],
 sem:[
 [
  {c:"4501141",n:"Matemáticas I",ht:3,hp:2,hl:0,uc:4,a:"bas",p:[]},
  {c:"4501241",n:"Química",ht:2,hp:2,hl:3,uc:4,a:"bas",p:[]},
  {c:"4501221",n:"Introducción a la ingeniería industrial",ht:1,hp:2,hl:0,uc:2,a:"ges",p:[]},
  {c:"4501121",n:"Lenguaje y comunicación",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4503121",n:"Metodología de la investigación I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4502121",n:"Actividad de orientación",ht:0,hp:4,hl:0,uc:2,a:"int",p:[]},
  {c:"4501111",n:"Act. de formación cultural I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4502111",n:"Educación salud física y deportes I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4501242",n:"Matemáticas II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4501141"]},
  {c:"4501232",n:"Álgebra lineal",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4501141"]},
  {c:"4502232",n:"Física I",ht:2,hp:3,hl:0,uc:3,a:"bas",p:["4501141"]},
  {c:"4503232",n:"Dibujo I",ht:2,hp:2,hl:0,uc:3,a:"comp",p:[]},
  {c:"4501122",n:"Inglés I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4501112",n:"Act. de formación cultural II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4502112",n:"Educación salud física y deportes II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4501243",n:"Matemáticas III",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4501242"]},
  {c:"4502243",n:"Física II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4502232","4501242"]},
  {c:"4501233",n:"Informática",ht:1,hp:2,hl:2,uc:3,a:"comp",p:["4501242"]},
  {c:"4501333",n:"Dibujo II",ht:2,hp:2,hl:0,uc:3,a:"comp",p:["4503232"]},
  {c:"4502223",n:"Inglés II",ht:1,hp:2,hl:0,uc:2,a:"int",p:["4501122"]}
 ],
 [
  {c:"4501244",n:"Matemáticas IV",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4501243"]},
  {c:"4501224",n:"Laboratorio de física",ht:1,hp:0,hl:3,uc:2,a:"bas",p:["4502243"]},
  {c:"4501234",n:"Programación",ht:1,hp:2,hl:2,uc:3,a:"comp",p:["4501233"]},
  {c:"4501324",n:"Dibujo de máquinas",ht:1,hp:3,hl:0,uc:2,a:"comp",p:["4501333"]},
  {c:"4501344",n:"Circuitos eléctricos",ht:2,hp:2,hl:2,uc:4,a:"mec",p:["4502243"]},
  {c:"4502334",n:"Estadística I",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4501242"]},
  {c:"4501334",n:"Electiva I",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"51 UC"}
 ],
 [
  {c:"4501345",n:"Mecánica aplicada",ht:3,hp:2,hl:0,uc:4,a:"mec",p:["4502232","4501244"]},
  {c:"4504335",n:"Termodinámica",ht:2,hp:2,hl:0,uc:3,a:"mec",p:["4501241","4501244"]},
  {c:"4502335",n:"Ingeniería de costos",ht:2,hp:2,hl:0,uc:3,a:"ges",p:["4502334"]},
  {c:"4503335",n:"Análisis numérico",ht:2,hp:2,hl:0,uc:3,a:"comp",p:["4501244","4501234"]},
  {c:"4505335",n:"Estadística II",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4502334"]},
  {c:"4501335",n:"Electiva II",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"72 UC"}
 ],
 [
  {c:"4501346",n:"Resistencia y ensayo de los materiales",ht:2,hp:2,hl:3,uc:4,a:"mec",p:["4501345"]},
  {c:"4501326",n:"Tecnología de los materiales",ht:1,hp:2,hl:0,uc:2,a:"mec",p:["4501345"],co:["4501346"]},
  {c:"4502336",n:"Investigación de operaciones I",ht:2,hp:2,hl:0,uc:3,a:"prod",p:["4503335"]},
  {c:"4503336",n:"Control de calidad",ht:2,hp:2,hl:0,uc:3,a:"prod",p:["4505335"]},
  {c:"4504336",n:"Ingeniería química",ht:2,hp:2,hl:0,uc:3,a:"mec",p:["4504335"]},
  {c:"4501236",n:"Metodología de la investigación II",ht:2,hp:2,hl:0,uc:3,a:"int",p:["4503121"],px:"91 UC"},
  {c:"4501336",n:"Electiva III",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"91 UC"},
  {c:"4500006",n:"Taller de inducción al servicio comunitario",ht:4,hp:0,hl:0,uc:0,a:"soc",p:[],px:"Hasta 5.º sem. aprob. / 91 UC"}
 ],
 [
  {c:"4501347",n:"Ingeniería de trabajo",ht:2,hp:2,hl:2,uc:4,a:"prod",p:["4502336","4502335"]},
  {c:"4504337",n:"Investigación de operaciones II",ht:2,hp:2,hl:0,uc:3,a:"prod",p:["4502336"]},
  {c:"4502337",n:"Elementos de máquinas",ht:2,hp:2,hl:0,uc:3,a:"mec",p:["4501324","4501346"]},
  {c:"4502347",n:"Fenómenos de transporte",ht:2,hp:2,hl:3,uc:4,a:"mec",p:["4504336"]},
  {c:"4503337",n:"Ingeniería económica",ht:2,hp:2,hl:0,uc:3,a:"ges",p:["4502335"]},
  {c:"4501337",n:"Electiva IV",ht:2,hp:2,hl:0,uc:3,a:"ele",p:[],px:"112 UC"},
  {c:"4500007",n:"Proyecto de servicio comunitario",ht:4,hp:0,hl:0,uc:0,a:"soc",p:["4500006"],px:"112 UC"}
 ],
 [
  {c:"4501338",n:"Plantas industriales",ht:2,hp:2,hl:0,uc:3,a:"prod",p:["4501347"]},
  {c:"4501348",n:"Transferencia de calor",ht:3,hp:2,hl:0,uc:4,a:"mec",p:["4502347"]},
  {c:"4502338",n:"Mantenimiento industrial",ht:2,hp:2,hl:0,uc:3,a:"prod",p:["4505335"],px:"132 UC"},
  {c:"4502348",n:"Procesos de manufactura",ht:2,hp:2,hl:2,uc:4,a:"prod",p:["4501346","4501326"]},
  {c:"4503338",n:"Planificación y control de la producción",ht:2,hp:2,hl:0,uc:3,a:"prod",p:["4501347"]},
  {c:"4501328",n:"Electiva V",ht:1,hp:2,hl:0,uc:2,a:"ele",p:[],px:"132 UC"},
  {c:"4500008",n:"Proyecto de servicio comunitario (cont.)",ht:4,hp:0,hl:0,uc:0,a:"soc",p:["4500007"]}
 ],
 [
  {c:"4502339",n:"Investigación de mercado",ht:2,hp:2,hl:0,uc:3,a:"ges",p:["4501338"],px:"151 UC"},
  {c:"4503339",n:"Gerencia industrial",ht:2,hp:2,hl:0,uc:3,a:"ges",p:["4503337"],px:"151 UC"},
  {c:"4503329",n:"Administración de personal",ht:1,hp:2,hl:0,uc:2,a:"ges",p:[],px:"151 UC"},
  {c:"4502329",n:"Higiene y seguridad industrial",ht:1,hp:2,hl:0,uc:2,a:"ges",p:[],px:"151 UC"},
  {c:"4501449",n:"Proyecto de investigación",ht:2,hp:6,hl:0,uc:4,a:"prac",p:[],px:"Hasta 8.º sem. aprob. / 151 UC"},
  {c:"4501329",n:"Ética y deontología profesional",ht:2,hp:0,hl:0,uc:2,a:"int",p:[],px:"151 UC"},
  {c:"4501339",n:"Electiva VI",ht:2,hp:2,hl:0,uc:3,a:"ele",p:[],px:"151 UC"}
 ],
 [
  {c:"4514610",n:"Trabajo de grado",ht:2,hp:12,hl:0,uc:6,a:"prac",p:[],px:"170 UC"},
  {c:"4514810",n:"Pasantía",ht:0,hp:20,hl:0,uc:8,a:"prac",p:[],px:"170 UC"}
 ]]
},
mnt: {
 title:"Ing. de Mantenimiento Mecánico", plan:"Plan de estudios 2012-1 (código 46)", pref:"46", color:"navy", total:184,
 areas:{ bas:["Ciencias básicas","teal"], mec:["Mecánica y materiales","pink"], term:["Térmica y procesos de fabricación","orange"], man:["Mantenimiento y gestión","blue"], comp:["Computación, dibujo y electrotecnia","green"], int:["Formación integral","yellow"], ele:["Electivas","purple"], prac:["Prácticas profesionales y trabajo de grado","navy"], soc:["Extensión social (servicio comunitario)","gray"] },
 notes:[
  "<b>4600006</b>: inducción del servicio comunitario, requiere hasta el 5.º semestre aprobado y 94 UC. <b>4600007/4600008</b>: ejecución del proyecto.",
  "Proyecto de Investigación exige hasta el 8.º semestre aprobado y 151 UC. Trabajo de Grado y Pasantía exigen 170 UC.",
  "Total de horas de la carrera: 5346 HC."
 ],
 sem:[
 [
  {c:"4601141",n:"Matemáticas I",ht:3,hp:2,hl:0,uc:4,a:"bas",p:[]},
  {c:"4601241",n:"Química I",ht:2,hp:2,hl:3,uc:4,a:"bas",p:[]},
  {c:"4601221",n:"Intro. a la ing. de mantenimiento mecánico",ht:1,hp:2,hl:0,uc:2,a:"man",p:[]},
  {c:"4601121",n:"Lenguaje y comunicación",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4603121",n:"Metodología de la investigación I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4602121",n:"Actividad de orientación",ht:0,hp:4,hl:0,uc:2,a:"int",p:[]},
  {c:"4601111",n:"Act. de formación cultural I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4602111",n:"Educación salud física y deportes I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4601242",n:"Matemáticas II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4601141"]},
  {c:"4601232",n:"Álgebra lineal",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4601141"]},
  {c:"4601332",n:"Química II",ht:2,hp:3,hl:0,uc:3,a:"bas",p:["4601241"]},
  {c:"4602232",n:"Física I",ht:2,hp:3,hl:0,uc:3,a:"bas",p:["4601141"]},
  {c:"4603232",n:"Dibujo",ht:2,hp:2,hl:0,uc:3,a:"comp",p:[]},
  {c:"4601122",n:"Inglés I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4601112",n:"Act. de formación cultural II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4602112",n:"Educación salud física y deportes II",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4601243",n:"Matemáticas III",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4601242"]},
  {c:"4602243",n:"Física II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4602232","4601242"]},
  {c:"4601333",n:"Mecánica estática",ht:2,hp:3,hl:0,uc:3,a:"mec",p:["4601242","4602232"]},
  {c:"4601323",n:"Dibujo mecánico",ht:1,hp:3,hl:0,uc:2,a:"comp",p:["4603232","4601232"]},
  {c:"4601223",n:"Informática",ht:1,hp:2,hl:0,uc:2,a:"comp",p:["4601242"]},
  {c:"4602223",n:"Inglés II",ht:1,hp:2,hl:0,uc:2,a:"int",p:["4601122"]}
 ],
 [
  {c:"4601244",n:"Matemáticas IV",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4601243"]},
  {c:"4601224",n:"Laboratorio de física",ht:1,hp:0,hl:3,uc:2,a:"bas",p:["4602243"]},
  {c:"4601234",n:"Mecánica dinámica",ht:2,hp:3,hl:0,uc:3,a:"mec",p:["4601333","4601243"]},
  {c:"4604334",n:"Ciencia de los materiales",ht:2,hp:3,hl:0,uc:3,a:"mec",p:["4601332"]},
  {c:"4603334",n:"Termodinámica I",ht:2,hp:2,hl:0,uc:3,a:"term",p:["4601242","4601332"]},
  {c:"4602334",n:"Estadística",ht:2,hp:2,hl:0,uc:3,a:"bas",p:["4601242"]},
  {c:"4601334",n:"Electiva I",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"55 UC"}
 ],
 [
  {c:"4604335",n:"Resistencia de materiales",ht:2,hp:2,hl:0,uc:3,a:"mec",p:["4604334","4601333"]},
  {c:"4601325",n:"Laboratorio de materiales",ht:0,hp:0,hl:4,uc:2,a:"mec",p:["4604334","4601332"]},
  {c:"4601345",n:"Mecánica de fluidos",ht:2,hp:1,hl:3,uc:4,a:"mec",p:["4603334"]},
  {c:"4602335",n:"Mecanismos",ht:2,hp:2,hl:0,uc:3,a:"mec",p:["4601234","4601323"]},
  {c:"4603335",n:"Matemáticas aplicada",ht:2,hp:3,hl:0,uc:3,a:"bas",p:["4601244"]},
  {c:"4601335",n:"Electiva II",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"76 UC"}
 ],
 [
  {c:"4601326",n:"Elementos de máquinas I",ht:1,hp:3,hl:0,uc:2,a:"mec",p:["4604335","4604334"]},
  {c:"4602336",n:"Mantenimiento industrial",ht:2,hp:3,hl:0,uc:3,a:"man",p:["4601221","4602334"]},
  {c:"4603336",n:"Termodinámica II",ht:2,hp:3,hl:0,uc:3,a:"term",p:["4601244","4603334"]},
  {c:"4604336",n:"Proceso de fabricación I",ht:2,hp:3,hl:0,uc:3,a:"term",p:["4604334","4601323"]},
  {c:"4602326",n:"Electrotecnia I",ht:1,hp:3,hl:0,uc:2,a:"comp",p:["4601224"]},
  {c:"4601236",n:"Metodología de la investigación II",ht:2,hp:2,hl:0,uc:3,a:"int",p:["4603121"],px:"94 UC"},
  {c:"4601336",n:"Electiva III",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"94 UC"},
  {c:"4600006",n:"Taller de inducción al servicio comunitario",ht:4,hp:0,hl:0,uc:0,a:"soc",p:[],px:"Hasta 5.º sem. aprob. / 94 UC"}
 ],
 [
  {c:"4601347",n:"Transferencia de calor",ht:3,hp:2,hl:0,uc:4,a:"term",p:["4603336"]},
  {c:"4604337",n:"Proceso de fabricación II",ht:2,hp:2,hl:0,uc:3,a:"term",p:["4604336"],co:["4601317"]},
  {c:"4601317",n:"Laboratorio de proceso de fabricación",ht:0,hp:0,hl:3,uc:1,a:"term",p:[],co:["4604337"]},
  {c:"4601327",n:"Electrotecnia II",ht:1,hp:3,hl:0,uc:2,a:"comp",p:["4602326"]},
  {c:"4602337",n:"Planificación y control de mantenimiento",ht:2,hp:2,hl:0,uc:3,a:"man",p:["4602336"]},
  {c:"4603337",n:"Control de calidad",ht:2,hp:2,hl:0,uc:3,a:"man",p:["4602334"]},
  {c:"4602327",n:"Ingeniería económica",ht:1,hp:2,hl:0,uc:2,a:"man",p:["4602334"]},
  {c:"4601337",n:"Electiva IV",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"113 UC"},
  {c:"4600007",n:"Proyecto de servicio comunitario",ht:4,hp:0,hl:0,uc:0,a:"soc",p:["4600006"],px:"113 UC"}
 ],
 [
  {c:"4603338",n:"Elementos de máquinas II",ht:2,hp:2,hl:0,uc:3,a:"mec",p:["4601326"]},
  {c:"4602338",n:"Aire acondicionado",ht:2,hp:3,hl:0,uc:3,a:"term",p:["4603336","4601347"]},
  {c:"4604338",n:"Corrosión",ht:2,hp:2,hl:0,uc:3,a:"mec",p:["4604337"]},
  {c:"4601328",n:"Controles automáticos",ht:1,hp:3,hl:0,uc:2,a:"comp",p:["4603335","4601345"]},
  {c:"4601318",n:"Laboratorio de mantenimiento",ht:0,hp:0,hl:2,uc:1,a:"man",p:["4602337"]},
  {c:"4602328",n:"Higiene y seguridad industrial",ht:1,hp:2,hl:0,uc:2,a:"man",p:["4602336"]},
  {c:"4601338",n:"Electiva V",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"134 UC"},
  {c:"4600008",n:"Proyecto de servicio comunitario (cont.)",ht:4,hp:0,hl:0,uc:0,a:"soc",p:["4600007"]}
 ],
 [
  {c:"4602329",n:"Soldadura",ht:1,hp:2,hl:0,uc:2,a:"term",p:["4604337"],co:["4602339"]},
  {c:"4602339",n:"Inspección y análisis de fallas",ht:2,hp:3,hl:0,uc:3,a:"man",p:[],co:["4602329"]},
  {c:"4603329",n:"Laboratorio de instrumentación",ht:0,hp:0,hl:4,uc:2,a:"comp",p:["4601328"]},
  {c:"4603339",n:"Lubricación industrial",ht:2,hp:2,hl:0,uc:3,a:"man",p:["4601318","4601345"]},
  {c:"4601449",n:"Proyecto de investigación",ht:2,hp:6,hl:0,uc:4,a:"prac",p:[],px:"Hasta 8.º sem. aprob. / 151 UC"},
  {c:"4601329",n:"Ética y deontología profesional",ht:2,hp:0,hl:0,uc:2,a:"int",p:[],px:"151 UC"},
  {c:"4601339",n:"Electiva VI",ht:3,hp:0,hl:0,uc:3,a:"ele",p:[],px:"151 UC"}
 ],
 [
  {c:"4614610",n:"Trabajo de grado",ht:2,hp:12,hl:0,uc:6,a:"prac",p:[],px:"170 UC"},
  {c:"4614810",n:"Pasantía",ht:0,hp:20,hl:0,uc:8,a:"prac",p:[],px:"170 UC"}
 ]]
},
dsi: {
 title:"Ingeniería de Diseño Industrial", plan:"Plan de estudios 2012-1 (código 48)", pref:"48", color:"yellow", total:180,
 areas:{ dis:["Diseño industrial, historia y creatividad","pink"], graf:["Expresión gráfica, modelos y computación","green"], bas:["Ciencias básicas","teal"], tec:["Materiales, mecánica y calidad","orange"], ges:["Gestión, producción y mercado","blue"], int:["Formación integral","yellow"], ele:["Electivas","purple"], prac:["Prácticas profesionales y trabajo de grado","navy"], soc:["Extensión social (servicio comunitario)","gray"] },
 notes:[
  "<b>4800006</b>: inducción del servicio comunitario, requiere hasta el 5.º semestre aprobado y 102 UC. <b>4800007/4800008</b>: ejecución del proyecto.",
  "Diseño Industrial IX exige además 152 UC. Trabajo de Grado y Pasantía exigen 166 UC.",
  "Total de horas de la carrera: 4806 HC."
 ],
 sem:[
 [
  {c:"4801251",n:"Diseño industrial I",ht:3,hp:4,hl:0,uc:5,a:"dis",p:[]},
  {c:"4801231",n:"Dibujo I",ht:2,hp:2,hl:0,uc:3,a:"graf",p:[]},
  {c:"4801141",n:"Matemáticas I",ht:3,hp:2,hl:0,uc:4,a:"bas",p:[]},
  {c:"4801121",n:"Lenguaje y comunicación",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4803121",n:"Metodología de la investigación I",ht:1,hp:2,hl:0,uc:2,a:"int",p:[]},
  {c:"4802121",n:"Actividad de orientación",ht:0,hp:4,hl:0,uc:2,a:"int",p:[]},
  {c:"4802111",n:"Act. de formación cultural I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]},
  {c:"4801111",n:"Educación salud física y deportes I",ht:0,hp:2,hl:0,uc:1,a:"int",p:[]}
 ],
 [
  {c:"4801352",n:"Diseño industrial II",ht:3,hp:4,hl:0,uc:5,a:"dis",p:["4801251"]},
  {c:"4801332",n:"Dibujo II",ht:2,hp:2,hl:0,uc:3,a:"graf",p:["4801231"]},
  {c:"4802332",n:"Diseño gráfico I",ht:2,hp:3,hl:0,uc:3,a:"graf",p:["4801231"]},
  {c:"4801232",n:"Geometría descriptiva",ht:1,hp:4,hl:0,uc:3,a:"graf",p:["4801141"]},
  {c:"4801242",n:"Matemáticas II",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4801141"]},
  {c:"4802112",n:"Act. de formación cultural II",ht:0,hp:2,hl:0,uc:1,a:"int",p:["4802111"]},
  {c:"4801112",n:"Educación salud física y deportes II",ht:0,hp:2,hl:0,uc:1,a:"int",p:["4801111"]}
 ],
 [
  {c:"4801353",n:"Diseño industrial III",ht:3,hp:4,hl:0,uc:5,a:"dis",p:["4801352"]},
  {c:"4801333",n:"Diseño gráfico II",ht:2,hp:3,hl:0,uc:3,a:"graf",p:["4802332"]},
  {c:"4802333",n:"Taller de modelos I",ht:2,hp:2,hl:0,uc:3,a:"graf",p:["4801251"]},
  {c:"4801243",n:"Matemáticas III",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4801242"]},
  {c:"4801233",n:"Química",ht:2,hp:0,hl:3,uc:3,a:"bas",p:[]},
  {c:"4802233",n:"Física I",ht:2,hp:0,hl:3,uc:3,a:"bas",p:["4801141"]}
 ],
 [
  {c:"4801354",n:"Diseño industrial IV",ht:3,hp:4,hl:0,uc:5,a:"dis",p:["4801353"]},
  {c:"4801324",n:"Técnicas de presentación",ht:1,hp:2,hl:0,uc:2,a:"graf",p:["4801333"]},
  {c:"4802224",n:"Informática",ht:1,hp:2,hl:0,uc:2,a:"graf",p:["4801242"]},
  {c:"4801344",n:"Matemáticas IV",ht:3,hp:2,hl:0,uc:4,a:"bas",p:["4801243"]},
  {c:"4802324",n:"Física II",ht:2,hp:0,hl:3,uc:2,a:"bas",p:["4802233"]},
  {c:"4801224",n:"Mecánica aplicada",ht:1,hp:2,hl:0,uc:2,a:"tec",p:["4802233"]},
  {c:"4801244",n:"Materiales y procesos",ht:3,hp:3,hl:0,uc:4,a:"tec",p:["4801233"]}
 ],
 [
  {c:"4801355",n:"Diseño industrial V",ht:3,hp:4,hl:0,uc:5,a:"dis",p:["4801354"]},
  {c:"4801325",n:"Historia del diseño y las artes aplicadas I",ht:0,hp:2,hl:0,uc:2,a:"dis",p:["4801352"]},
  {c:"4801335",n:"Taller de modelos II",ht:2,hp:2,hl:0,uc:3,a:"graf",p:["4802333"]},
  {c:"4802335",n:"Ergonomía",ht:1,hp:4,hl:0,uc:3,a:"tec",p:["4801352"]},
  {c:"4803335",n:"Mecanismos",ht:2,hp:2,hl:0,uc:3,a:"tec",p:["4801224"]},
  {c:"4801225",n:"Psicología industrial",ht:2,hp:0,hl:0,uc:2,a:"ges",p:["4802121"]},
  {c:"4801125",n:"Electiva I",ht:2,hp:0,hl:0,uc:2,a:"ele",p:[],px:"82 UC"}
 ],
 [
  {c:"4801356",n:"Diseño industrial VI",ht:3,hp:4,hl:0,uc:5,a:"dis",p:["4801355"]},
  {c:"4802326",n:"Historia del diseño y las artes plásticas II",ht:0,hp:2,hl:0,uc:2,a:"dis",p:["4801325"]},
  {c:"4801336",n:"Resistencia de materiales",ht:2,hp:2,hl:0,uc:3,a:"tec",p:["4801244","4801224"]},
  {c:"4801326",n:"Estadística",ht:2,hp:1,hl:0,uc:2,a:"bas",p:["4801242"]},
  {c:"4804326",n:"Publicidad y mercadeo",ht:1,hp:3,hl:0,uc:2,a:"ges",p:["4801324"]},
  {c:"4801226",n:"Organización y administración de empresas",ht:2,hp:0,hl:0,uc:2,a:"ges",p:["4801225"]},
  {c:"4801236",n:"Metodología de la investigación II",ht:2,hp:2,hl:0,uc:3,a:"int",p:[],px:"102 UC"},
  {c:"4803326",n:"Electiva II",ht:2,hp:0,hl:0,uc:2,a:"ele",p:[],px:"102 UC"},
  {c:"4800006",n:"Taller de inducción al servicio comunitario",ht:0,hp:0,hl:0,uc:0,a:"soc",p:[],px:"Hasta 5.º sem. aprob. / 102 UC"}
 ],
 [
  {c:"4801357",n:"Diseño industrial VII",ht:3,hp:4,hl:0,uc:5,a:"dis",p:["4801356"]},
  {c:"4801237",n:"Creatividad",ht:2,hp:2,hl:0,uc:3,a:"dis",p:[],nt:"El pensum oficial cita un código inexistente (4802336); sin prelación hasta confirmar."},
  {c:"4801327",n:"Control de calidad",ht:1,hp:2,hl:0,uc:2,a:"tec",p:["4801336"]},
  {c:"4801337",n:"Ingeniería del trabajo",ht:2,hp:2,hl:0,uc:3,a:"ges",p:["4802335"]},
  {c:"4802327",n:"Electiva III",ht:3,hp:0,hl:0,uc:2,a:"ele",p:["4803326"]},
  {c:"4800007",n:"Proyecto de servicio comunitario",ht:0,hp:0,hl:0,uc:0,a:"soc",p:["4800006"],px:"123 UC"}
 ],
 [
  {c:"4801358",n:"Diseño industrial VIII",ht:3,hp:4,hl:0,uc:5,a:"dis",p:["4801357"]},
  {c:"4801338",n:"Planificación y control de la producción",ht:2,hp:2,hl:0,uc:3,a:"ges",p:["4801327"]},
  {c:"4801328",n:"Derecho laboral",ht:2,hp:0,hl:0,uc:2,a:"ges",p:["4801337"]},
  {c:"4802328",n:"Higiene y seguridad industrial",ht:2,hp:0,hl:0,uc:2,a:"ges",p:["4801327"]},
  {c:"4803328",n:"Electiva IV",ht:2,hp:0,hl:0,uc:2,a:"ele",p:[],px:"138 UC"},
  {c:"4800008",n:"Proyecto de servicio comunitario (cont.)",ht:0,hp:0,hl:0,uc:0,a:"soc",p:["4800007"]}
 ],
 [
  {c:"4801359",n:"Diseño industrial IX",ht:3,hp:4,hl:0,uc:5,a:"dis",p:["4801358"],px:"152 UC"},
  {c:"4801239",n:"Comportamiento del consumidor",ht:3,hp:0,hl:0,uc:3,a:"ges",p:["4802326"]},
  {c:"4802329",n:"Toma de decisiones",ht:2,hp:0,hl:0,uc:2,a:"ges",p:["4801338"]},
  {c:"4801329",n:"Ética y deontología profesional",ht:2,hp:0,hl:0,uc:2,a:"int",p:[],px:"152 UC"},
  {c:"4803329",n:"Electiva V",ht:2,hp:0,hl:0,uc:2,a:"ele",p:[],px:"152 UC"}
 ],
 [
  {c:"4814610",n:"Trabajo de grado",ht:2,hp:14,hl:0,uc:6,a:"prac",p:[],px:"166 UC"},
  {c:"4814810",n:"Pasantía",ht:0,hp:20,hl:0,uc:8,a:"prac",p:[],px:"166 UC"}
 ]]
}
};
