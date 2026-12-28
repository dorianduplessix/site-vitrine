import {createHash} from 'node:crypto';
import {readFile,readdir,mkdir,writeFile,unlink,stat} from 'node:fs/promises';
import {basename,dirname,join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const contentDir=join(root,'content','realisations');
const outputDir=join(root,'dist','realisations');
const distDir=join(root,'dist');
const imageMetadata=JSON.parse(await readFile(join(root,'content','image-metadata.json'),'utf8'));

const serviceTowns=['Guidel','Lorient','Quimperlé','Quéven','Ploemeur','Hennebont','Gestel','Lanester','Caudan','Larmor-Plage','Pont-Scorff','Clohars-Carnoët','Moëlan-sur-Mer','Inzinzac-Lochrist'];
const serviceAreas=()=>serviceTowns.map(name=>({'@type':'City',name}));

const services={
  "renovation-interieure":{
    "label": "Rénovation intérieure",
    "heading": "Rénovation intérieure",
    "url": "/services/renovation-interieure",
    "file": "renovation-interieure.html",
    "seoTitle": "Rénovation intérieure à Lorient et Guidel | Duplessix Multi-Services",
    "seoDescription": "Travaux de rénovation intérieure à Guidel, Lorient et Quimperlé. Murs, plafonds, sols, cloisons, plomberie et aménagement intérieur. Devis gratuit.",
    "projects": [
      "reprise-plancher-degat-eaux-clohars",
      "enduit-chaux-mur-pierre",
      "mur-enduit-renove",
      "preparation-dalle-ragreage-parquet",
      "salle-deau-complete",
      "peinture-appartement-renove"
    ]
  },
  "renovation-appartement":{
    "label": "Rénovation d’appartement",
    "heading": "Rénovation d’appartement",
    "url": "/services/renovation-appartement",
    "file": "renovation-appartement.html",
    "seoTitle": "Rénovation d’appartement à Lorient et Guidel | Duplessix Multi-Services",
    "seoDescription": "Rénovation et remise en état d’appartement autour de Lorient, Guidel et Quimperlé. Peinture, enduits, plomberie, salle de bains et petits travaux. Devis gratuit.",
    "projects": [
      "peinture-appartement-renove",
      "salle-eau-creation-complete",
      "remplacement-baignoire-par-douche",
      "remplacement-hotte-lorient",
      "preparation-dalle-ragreage-parquet"
    ]
  },
  'renovation-salle-deau':{label:'Rénovation de salle d’eau',heading:'Rénovation de salle de bains et salle d’eau',url:'/services/renovation-salle-deau',file:'renovation-salle-deau.html',seoTitle:'Rénovation de salle de bains à Guidel et Lorient | Duplessix Multi-Services',seoDescription:'Rénovation de salle de bains à Guidel, Lorient et Quimperlé. Douche à la place de la baignoire, reprise de plomberie ou création complète. Devis gratuit.'},
  'enduit-peinture-placo':{label:'Enduit, peinture & placo',heading:'Enduits et peinture intérieure',url:'/services/enduit-peinture-placo',file:'enduit-peinture-placo.html',seoTitle:'Travaux de peinture et enduits | Duplessix Multi-Services',seoDescription:'Artisan multiservices à Guidel, Dorian Duplessix répare et lisse les murs, réalise des enduits à la chaux et peint murs et plafonds autour de Lorient et Quimperlé.'},
  'petits-travaux':{label:'Dépannage & petits travaux',url:'/services/petits-travaux',file:'petits-travaux.html',seoTitle:'Petits travaux et dépannage Lorient | Duplessix Multi-Services',seoDescription:'Besoin d’un artisan pour vos petits travaux ? Fixations, réparations, plomberie et dépannage à Lorient, Guidel, Quimperlé et alentours. Devis gratuit.'},
  'exterieurs':{label:'Extérieurs & menuiseries',url:'/services/exterieurs',file:'exterieurs.html',seoTitle:'Menuiserie extérieure à Lorient et Quimperlé | Duplessix Multi-Services',seoDescription:'Volets en bois à l’identique, rénovation de garde-corps, ponçage et lasure de cabanons, construction d’abris à Guidel et autour de Lorient et Quimperlé.'},
  'maintenance-immobiliere':{label:'Maintenance immobilière',url:'/services/maintenance-immobiliere',file:'maintenance-immobiliere.html',seoTitle:'Maintenance immobilière Lorient–Quimperlé | Duplessix Multi-Services',seoDescription:'Agences et bailleurs à Lorient, Guidel et Quimperlé, confiez à Dorian Duplessix les réparations en logement occupé et la remise en état entre deux locations.'}
};

const serviceFaqs={
  "renovation-interieure":[
    ["Quel budget prévoir pour une rénovation intérieure ?","Le prix dépend surtout de ce qu’il faut reprendre avant les finitions. Pour une chambre, le devis peut se limiter à la préparation des murs et à la peinture. Si le plancher est dégradé, il faut aussi chiffrer la dépose, la reprise du support et la repose du sol. Indiquez les dimensions de chaque pièce et les éléments que vous souhaitez conserver."],
    ["Dans quel ordre effectuer les travaux de rénovation ?","On commence par examiner les supports et repérer les passages de tuyaux. Les déposes et les reprises de plancher précèdent généralement les cloisons et les raccordements. Viennent ensuite les enduits et la peinture, puis le revêtement de sol et les plinthes. Si le parquet reste en place, il est protégé dès le début."],
    ["Peut-on rénover une maison pièce par pièce ?","Oui. Avant de commencer une chambre, vérifiez par exemple si le futur sol doit se prolonger dans le couloir. Choisir son épaisseur dès le départ permet de prévoir le raccord au seuil et le jeu sous la porte."],
    ["Comment rénover des murs anciens ou irréguliers ?","Une fois le revêtement déposé, Dorian vérifie si le fond tient bien. Quelques défauts peuvent se reprendre localement. Pour obtenir un mur lisse, il peut être nécessaire de l’enduire sur toute sa surface. Sur un mur en pierre, un enduit à la chaux peut conserver un relief plus rustique."],
    ["Peut-on continuer à habiter le logement pendant les travaux ?","C’est souvent possible si les travaux se limitent à une pièce. Pour un couloir, un escalier ou la seule salle d’eau du logement, il faut prévoir les périodes sans accès. Précisez dès la visite quelles pièces doivent rester utilisables."],
    ["Peut-on conserver un parquet ancien lors d’une rénovation ?","Oui, si les lames sont en bon état et que leur assemblage permet une dépose sans trop de casse. À Clohars-Carnoët, Dorian a numéroté les lames avant de les déposer. Il a ainsi pu les remettre à leur place après avoir reconstruit le plancher."],
    ["Peut-on regrouper plusieurs travaux avec un seul artisan ?","Oui. Dorian peut par exemple reprendre une cloison, préparer les murs, les peindre puis poser les plinthes. La visite permet de préciser les travaux qu’il réalisera lui-même, ceux que vous souhaitez faire et les éventuelles interventions d’autres artisans."]
  ],
  "renovation-appartement":[
    ["Quel budget prévoir pour rénover un appartement ?","Deux appartements de même surface peuvent demander des travaux très différents. Repeindre des murs sains prend moins de temps que déposer un revêtement, réparer les supports et les lisser. Pour chiffrer le projet, indiquez la surface des pièces, leur état et les équipements à conserver. Dorian pourra distinguer les travaux prioritaires des options sur le devis."],
    ["Peut-on rénover un appartement pièce par pièce ?","Oui. Pour garder une chambre disponible, vous pouvez commencer par le séjour, puis y déplacer les meubles. Si une canalisation traverse plusieurs pièces, il vaut mieux prévoir son passage avant de refaire les murs concernés."],
    ["Quels travaux prévoir avant de remettre un appartement en location ?","Partez de l’état des lieux de sortie. Repérez les équipements en panne, les fuites et les fixations arrachées. Vérifiez ensuite les joints et les murs. Une retouche peut suffire si la teinte se raccorde bien. Sinon, repeindre le pan de mur entier évite les démarcations."],
    ["Combien de temps faut-il pour remettre un appartement en état ?","Le délai dépend des surfaces à préparer, des temps de séchage et de la disponibilité des équipements. Entre deux locations, indiquez les dates de sortie et de remise des clés. Après visite, Dorian vous précise ce qui peut être terminé dans cet intervalle."],
    ["Peut-on réaliser les travaux dans un appartement occupé ?","Cela dépend des pièces concernées. Il faut pouvoir dégager la zone de travail et maintenir un accès aux autres pièces. Si le logement ne possède qu’une douche ou un seul WC, la durée de leur indisponibilité est à prévoir avant de fixer les dates."],
    ["Comment organiser les travaux si j’habite à distance ?","Pour une résidence secondaire ou un bien loué, indiquez vos dates de présence et la personne qui peut ouvrir le logement. Une vue de chaque pièce et quelques photos des défauts permettent de préparer la visite. La remise des clés et les modalités de suivi sont à convenir avec Dorian."],
    ["Peut-on regrouper plusieurs prestations dans un même devis ?","Oui. Précisez les travaux souhaités pièce par pièce, y compris les petites réparations. Le devis délimite les interventions de Dorian et les finitions que vous gardez à votre charge. Si un autre artisan intervient, par exemple pour le carrelage, son rôle est précisé avant le chantier."]
  ],
  'renovation-salle-deau':[
    ['Peut-on remplacer une baignoire par une douche sans refaire tout le sol ?','Oui, si le carrelage existant peut être conservé. À Lorient, Dorian a réalisé un ragréage à l’emplacement de la baignoire pour rattraper le niveau du sol avant de poser le receveur. Le client a gardé à sa charge la finition du sol.'],
    ['Peut-on remplacer uniquement la douche ou le meuble vasque ?','Oui. Dorian vérifie d’abord les dimensions, l’état des supports et la position des arrivées d’eau et de l’évacuation. Ces vérifications permettent de préciser quels raccordements peuvent être conservés.'],
    ['Peut-on créer une salle d’eau dans une pièce sans arrivée d’eau ?','C’est possible si la configuration du logement permet d’acheminer l’eau chaude et l’eau froide et d’évacuer les eaux usées. À Lorient, Dorian a créé ces réseaux pour aménager une pièce avec douche, WC et meuble vasque.'],
    ['Peut-on installer un receveur extra-plat à la place d’une baignoire ?','Cela dépend de la hauteur disponible sous le receveur et de la pente nécessaire pour évacuer l’eau. Dorian vérifie la position de la canalisation existante et la place pour la bonde. Si le raccordement est trop haut, il peut être nécessaire de surélever le receveur.'],
    ['Comment se déroule le remplacement d’une baignoire par une douche ?','Après la dépose de la baignoire, Dorian vérifie le sol et les murs mis à nu. Il adapte les arrivées d’eau et l’évacuation, prépare les supports et réalise l’étanchéité prévue. La pose du receveur, du revêtement mural, de la robinetterie et de la paroi suit le plan retenu pour la pièce.'],
    ['Combien de temps la salle de bains sera-t-elle inutilisable ?','Le délai dépend des équipements à déposer, des reprises de plomberie et des temps de séchage. Un ragréage ou une reprise des murs peut prolonger le chantier. Si c’est votre seule salle de bains, signalez-le dès la visite pour prévoir les étapes et préciser quand la douche pourra être remise en service.'],
    ['Quelles solutions proposez-vous pour les murs de la douche ?','À Caudan, Dorian a posé des panneaux muraux et réalisé les raccords et les joints. Pour une salle d’eau carrelée à Lorient, il a préparé les supports et réalisé l’étanchéité de la douche. Un artisan partenaire a ensuite posé le carrelage.'],
    ['Dans quelles communes intervenez-vous ?','Dorian intervient dans un rayon d’environ 30 km autour de Guidel, notamment à Lorient, Quimperlé, Caudan, Quéven, Ploemeur et Hennebont.'],
    ['Le devis est-il gratuit et comment le préparer ?','Oui, le devis est gratuit. Indiquez la commune, les dimensions approximatives de la pièce et les équipements à conserver ou à remplacer. Après le premier échange, vous pouvez envoyer une vue d’ensemble et des photos des raccordements visibles. Une visite peut être nécessaire pour préciser les travaux.']
  ],
  'enduit-peinture-placo':[
    ['Peut-on faire réparer un seul mur abîmé ?','Oui. Dorian peut intervenir sur un seul mur ou plafond. Une photo de la pièce et un gros plan des défauts permettent de préparer le premier échange. Si le support se dégrade encore, il faut en identifier la cause avant de refaire la finition.'],
    ['Une retouche de peinture suffit-elle après un rebouchage ?','Cela dépend de la teinte, de la brillance et de l’âge de la peinture. Même avec la référence d’origine, une retouche peut rester visible. Repeindre le mur d’un angle à l’autre permet alors de retrouver un aspect uniforme.'],
    ['Pouvez-vous reprendre une cloison en placo après une ouverture ?','Oui. Dorian vérifie les bords de l’ouverture et les appuis disponibles pour fixer la plaque de remplacement. Il réalise ensuite les bandes et les passes d’enduit. Précisez si vous souhaitez aussi la mise en peinture.'],
    ['Peut-on peindre directement après avoir retiré du papier peint ?','Il faut d’abord vérifier si le mur présente des résidus de colle, des arrachements ou des creux. Une fois la colle éliminée et le support sec, quelques reprises peuvent suffire. Si les défauts sont répartis sur tout le mur, un ratissage permet de retrouver une surface régulière.'],
    ['Combien de couches de peinture faut-il prévoir ?','Le nombre de couches dépend du support, de la teinte de départ et du pouvoir couvrant de la peinture. Sur un mur neuf ou enduit, la couche d’impression prépare le fond. Elle se distingue des couches de finition qui donnent la teinte et l’aspect souhaités.'],
    ['Que prévoir pour repeindre un appartement entre deux locations ?','Indiquez les dates de départ et d’entrée des locataires et les pièces qui seront vides. Signalez les trous de fixation, les traces et les zones où la peinture se décolle. Le devis pourra distinguer les reprises ponctuelles des murs ou plafonds à repeindre entièrement.'],
    ['Peut-on conserver un aspect rustique sur un mur en pierre ?','Oui. Sur un chantier à Guidel, Dorian a comblé les creux avec une première couche d’enduit à la chaux, appelée couche de dressage. Les passes suivantes ont recouvert les pierres tout en conservant un léger relief. La finition s’accorde avec les poutres et les boiseries anciennes.'],
    ['Quelles informations donner pour un devis de peinture intérieure ?','Indiquez la commune, les dimensions des pièces, la hauteur sous plafond et les surfaces à peindre. Précisez si les pièces sont meublées et si le devis doit inclure les plafonds, les portes ou les plinthes.']
  ],
  'petits-travaux':[
    ['Intervenez-vous pour une seule petite réparation ?','Oui, lorsque la demande entre dans le champ d’intervention et que le déplacement reste cohérent.'],
    ['Peut-on regrouper plusieurs réparations lors d’une même intervention ?','Oui. Regrouper plusieurs petits travaux dans un même logement permet de limiter les déplacements et de traiter plusieurs besoins avec un seul interlocuteur.'],
    ['Comment obtenir une première estimation ?','Décrivez les travaux et envoyez quelques photographies avec les dimensions utiles. Dorian pourra vérifier la faisabilité, demander les informations manquantes et indiquer si une visite est nécessaire avant le devis.'],
    ['Dans quelles communes intervenez-vous ?','Principalement dans un rayon d’environ 30 kilomètres autour de Guidel, notamment à Lorient, Quimperlé, Quéven, Ploemeur, Hennebont et dans les communes voisines. Le déplacement dépend aussi de la nature et du volume des travaux.'],
    ['Travaillez-vous pour les propriétaires et les agences ?','Oui. Les remises en état, remplacements d’équipements et réparations entre deux locations peuvent être organisés avec le propriétaire, le bailleur ou l’agence.'],
    ['Quels travaux ne prenez-vous pas en charge ?','La faisabilité est confirmée au premier échange. Si la demande ne correspond pas aux compétences, aux assurances ou au volume de chantier adapté à l’entreprise, Dorian vous l’indique clairement avant l’établissement d’un devis.']
  ],
  'maintenance-immobiliere':[
    ['Que transmettre pour obtenir un devis après un état des lieux ?','Indiquez la commune, les réparations souhaitées pièce par pièce et la date prévue de remise des clés. Vous pouvez envoyer par e-mail les photos des défauts et les dimensions utiles. Un extrait de l’état des lieux limité aux travaux concernés suffit pour le premier échange.'],
    ['Pouvez-vous intervenir dans un logement encore occupé ?','Oui. Une fois les travaux validés par le propriétaire ou l’agence, Dorian peut convenir du rendez-vous directement avec le locataire si vous le souhaitez.'],
    ['Peut-on regrouper les réparations en un seul passage ?','Oui, si les fournitures sont disponibles et si les travaux le permettent. Une reprise à l’enduit suivie d’une mise en peinture peut nécessiter un second passage pour respecter le séchage.'],
    ['Que se passe-t-il si un autre défaut apparaît au démontage ?','Dorian vous explique ce qu’il a constaté et vous demande votre accord avant toute intervention supplémentaire. Il vous indique si un autre professionnel doit intervenir.'],
    ['Dans quel secteur intervenez-vous pour les agences et les bailleurs ?','Dorian intervient habituellement dans un rayon d’environ 30 kilomètres autour de Guidel, notamment à Lorient, Quimperlé, Ploemeur, Quéven, Caudan et Clohars-Carnoët.'],
    ['Comment suivre les travaux à distance ?','Vous pouvez convenir avec Dorian, avant son passage, des points à vérifier et des photos à recevoir avec le compte rendu. Pour un équipement remplacé, vous pouvez par exemple demander une photo de la nouvelle installation.']
  ],
  'exterieurs':[
    ['Quelles photos envoyer pour faire réparer des volets en bois ?','Une vue des volets fermés permet de voir leur forme et leur alignement. Ajoutez si possible un gros plan des parties abîmées, notamment en bas des volets et autour des fixations. Indiquez le nombre de volets concernés et leurs dimensions approximatives.'],
    ['Peut-on garder le même modèle de volets en les remplaçant ?','Oui, lorsque le modèle et les conditions de pose le permettent. À Inzinzac-Lochrist, Dorian a repris les dimensions et le mode d’assemblage des anciens volets pour fabriquer les nouveaux en bois exotique.'],
    ['Faut-il décaper le bois avant de refaire une lasure ?','Cela dépend de la tenue de l’ancienne finition et de sa compatibilité avec la nouvelle lasure. À Pont-Scorff, le cabanon a été entièrement poncé. À Guidel, la rénovation du garde-corps a nécessité un décapage complet et le remplacement de certaines pièces.'],
    ['Comment préparer un devis pour un abri en bois ?','Précisez ce que vous voulez stocker, les dimensions disponibles et la largeur de passage nécessaire. Une photo du sol et des accès aide à étudier les supports et la livraison des matériaux. L’implantation et les éventuelles démarches sont à vérifier avant de finaliser le devis.'],
    ['Peut-on remplacer un carreau cassé sur une fenêtre ancienne ?','Oui, si l’état du cadre le permet. Sur des fenêtres du XVIIIe siècle à Nantes, Dorian a remplacé une dizaine de carreaux de simple vitrage avec une pose traditionnelle au mastic. Ce déplacement à Nantes était exceptionnel.'],
    ['Dans quelles communes intervenez-vous pour les travaux extérieurs ?','Dorian intervient habituellement dans un rayon d’environ 30 kilomètres autour de Guidel, notamment à Lorient, Quimperlé, Ploemeur, Quéven, Pont-Scorff et Inzinzac-Lochrist. Pour un chantier plus éloigné, indiquez la commune dès le premier échange.']
  ]
};

const serviceEvidence={
  'renovation-salle-deau':{
    intro:'À Lorient, découvrez la création d’une salle d’eau et le remplacement d’une baignoire par une douche. À Caudan, suivez la rénovation complète d’une salle d’eau.',
    points:[
      'Création des évacuations d’eaux usées et des arrivées d’eau froide et d’eau chaude',
      'Dépose d’une baignoire, adaptation des réseaux et création d’un coffrage technique',
      'Pose et préparation des plaques de plâtre hydrofuges, étanchéité et revêtement mural',
      'Installation de la douche, du WC, du meuble vasque et des équipements',
      'Coordination avec un artisan partenaire lorsque le carrelage lui est confié'
    ]
  },
  'enduit-peinture-placo':{
    intro:'Ces trois chantiers montrent comment la préparation varie selon le support et le résultat souhaité.',
    points:[
      'Quimperlé — grattage, reprise de l’enduit, ponçage et peinture d’un mur ancien',
      'Lorient — mise en peinture des murs et plafonds dans plusieurs teintes',
      'Guidel — enduit à la chaux en plusieurs passes sur un mur en pierre, avec une finition rustique'
    ]
  },
  'petits-travaux':{
    intro:'Les chantiers publiés montrent la prise en charge de dépannages variés, du remplacement d’un équipement à la réparation de vitrages anciens, la préparation d’un sol et la reprise d’un plancher dégradé.',
    points:[
      'Dépose d’un équipement hors service',
      'Démontage partiel du meuble pour accéder à l’installation',
      'Pose, ajustement et vérification de la nouvelle hotte',
      'Remplacement de carreaux simple vitrage et finition au mastic de vitrier',
      'Nettoyage, primaire d’accrochage et ragréage fibré autolissant avant revêtement de sol',
      'Dépose d’un plancher dégradé, reprise des lambourdes et pose de dalles OSB'
    ]
  },
  'maintenance-immobiliere':{
    intro:'À Lorient, une agence a fait remplacer une hotte dans une cuisine aménagée. À Clohars-Carnoët, un dégât des eaux a nécessité de reconstruire le plancher tout en conservant le parquet.',
    points:[
      'Lorient — remplacement d’une hotte intégrée au meuble de cuisine',
      'Guidel — reprise des fixations d’un radiateur arraché du mur',
      'Clohars-Carnoët — remplacement des lambourdes et pose de dalles OSB',
      'Guidel — prolongement de la couverture en bac acier d’un cabanon'
    ]
  },
  'exterieurs':{
    intro:'À Kernascléden, l’abri sert à protéger le bois de chauffage. À Guidel, le client avait besoin d’un local fermé sous un hangar, avec de grandes portes et un plancher partiel pour les étagères.',
    points:[
      'Kernascléden — abri pour bois de chauffage couvert en bac acier imitation tuiles',
      'Guidel — local de stockage en ossature bois avec parois en panneaux OSB',
      'Pont-Scorff — ponçage complet et lasure d’un cabanon de jardin',
      'Guidel — consolidation et rénovation d’un garde-corps en bois',
      'Inzinzac-Lochrist — fabrication de volets en bois exotique à l’identique',
      'Guidel — prolongement de la couverture d’un cabanon pour éloigner l’eau du mur',
      'Nantes — remplacement de vitrages anciens au mastic lors d’un déplacement exceptionnel'
    ]
  }
};

const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
}[char]));

const normalizePath=value=>String(value??'').startsWith('/')?String(value):`/${value}`;
const responsiveImageAttributes=(value,sizes)=>{
  const src=normalizePath(value);
  const metadata=imageMetadata[src];
  if(!metadata)return `src="${esc(src)}"`;
  const dimensions=`width="${metadata.width}" height="${metadata.height}"`;
  if(!metadata.variant)return `src="${esc(src)}" ${dimensions}`;
  const srcset=`${esc(metadata.variant.path)} ${metadata.variant.width}w, ${esc(src)} ${metadata.width}w`;
  return `src="${esc(src)}" srcset="${srcset}" sizes="${esc(sizes)}" ${dimensions}`;
};
const slugFromFile=file=>basename(file,'.json');
const pageUrl=slug=>`/realisations/${slug}`;
const absoluteUrl=value=>`https://renovation-guidel.fr${normalizePath(value)}`;
const businessId='https://renovation-guidel.fr/#business';
const defaultShareImage='/assets/brand/og-duplessix-multi-services.webp';

async function writeIfChanged(path,content){
  let current;
  try{current=await readFile(path,'utf8');}catch{}
  if(current===content)return false;
  await writeFile(path,content,'utf8');
  return true;
}

async function lastModifiedDate(path){
  const repoPath=relative(root,path).replaceAll('\\','/');
  try{
    const dirty=execFileSync('git',['status','--porcelain','--',repoPath],{cwd:root,encoding:'utf8'}).trim();
    if(dirty)return new Date().toISOString().slice(0,10);
    const committed=execFileSync('git',['log','-1','--format=%cs','--',repoPath],{cwd:root,encoding:'utf8'}).trim();
    if(committed)return committed;
  }catch{}
  return (await stat(path)).mtime.toISOString().slice(0,10);
}

function breadcrumbSchema(items){
  return {
    '@type':'BreadcrumbList',
    itemListElement:items.map((item,index)=>({
      '@type':'ListItem',
      position:index+1,
      name:item.name,
      item:absoluteUrl(item.url)
    }))
  };
}

function header(){
  return `<a class="skip-link" href="#contenu">Aller au contenu</a>
  <header class="site-header"><nav class="nav wrap"><a class="brand" href="/"><span class="brand-mark"><img src="/favicon.png" alt="" width="42" height="42"></span><span>Duplessix Multi-Services<small>Rénovation & maintenance</small></span></a><button class="nav-toggle" type="button" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="navigation-principale">☰</button><div class="nav-links" id="navigation-principale"><a href="/#services">Services</a><a href="/realisations">Réalisations</a><a href="/a-propos">Dorian</a><a href="/contact">Contact</a></div><a class="btn" href="tel:+33659735020">Appeler</a></nav></header>`;
}

function footer(){
  return `<footer class="footer footer-compact"><div class="footer-bottom wrap"><span>© 2026 Duplessix Multi-Services</span><div class="footer-links"><a href="/zone-intervention">Zone d’intervention</a><a href="/plan-du-site">Plan du site</a><a href="/mentions">Mentions légales</a><a href="tel:+33659735020">06 59 73 50 20</a><a href="mailto:contact@renovation-guidel.fr">contact@renovation-guidel.fr</a></div></div></footer><script src="/assets/site.js?v=ga4-leads-4"></script>`;
}

function head({title,description,canonical,image,type='website',structuredData=[]}){
  const absolute=`https://renovation-guidel.fr${canonical}`;
  const shareImage=image||defaultShareImage;
  const imageUrl=`https://renovation-guidel.fr${esc(normalizePath(shareImage))}`;
  const imageMeta=`<meta property="og:image" content="${imageUrl}">\n  <meta name="twitter:image" content="${imageUrl}">`;
  const jsonLd=structuredData.length?`  <script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':structuredData}).replace(/</g,'\\u003c')}</script>\n`:'';
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${absolute}">
  <link rel="icon" href="/favicon.png" type="image/png">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  <link rel="stylesheet" href="/assets/styles.css?v=audit-1">
  <meta name="theme-color" content="#102a34">
  <meta property="og:type" content="${type}">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:site_name" content="Duplessix Multi-Services">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${absolute}">
  ${imageMeta}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
${jsonLd}
</head>`;
}

function serviceLinks(entry){
  return entry.services.map(key=>services[key]).filter(Boolean);
}

function card(entry,{compact=false}={}){
  const linked=serviceLinks(entry);
  const location=entry.city?`<p class="realisation-place">${esc(entry.city)}</p>`:'';
  const sizes=compact?'(max-width: 760px) calc(100vw - 40px), 380px':'(max-width: 760px) calc(100vw - 40px), 560px';
  return `<article class="realisation-card${compact?' compact':''}"><a href="${pageUrl(entry.slug)}"><div class="realisation-card-image"><img ${responsiveImageAttributes(entry.cover,sizes)} alt="${esc(entry.cover_alt||entry.title)}" loading="lazy" decoding="async"></div><div class="realisation-card-copy"><p class="eyebrow">${esc(linked.map(item=>item.label).join(' · '))}</p><h${compact?'3':'2'}>${esc(entry.title)}</h${compact?'3':'2'}>${location}<p>${esc(entry.summary)}</p><span class="text-link">Voir le chantier →</span></div></a></article>`;
}

function renderListing(entries){
  const cards=entries.map(entry=>card(entry)).join('');
  const title='Réalisations à Guidel, Lorient et alentours | Duplessix';
  const description='Découvrez les chantiers réalisés par Dorian Duplessix : dépannage, petits travaux, salles d’eau, peinture, menuiserie et travaux bois autour de Guidel.';
  const collectionSchema={
    '@type':'CollectionPage',
    '@id':'https://renovation-guidel.fr/realisations#page',
    name:title,
    description,
    url:'https://renovation-guidel.fr/realisations',
    inLanguage:'fr-FR',
    mainEntity:{
      '@type':'ItemList',
      itemListElement:entries.map((entry,index)=>({
        '@type':'ListItem',
        position:index+1,
        name:entry.title,
        url:absoluteUrl(pageUrl(entry.slug))
      }))
    }
  };
  const breadcrumbs=breadcrumbSchema([{name:'Accueil',url:'/'},{name:'Réalisations',url:'/realisations'}]);
  return `${head({title,description,canonical:'/realisations',structuredData:[collectionSchema,breadcrumbs]})}
<body>
  ${header()}
  <main id="contenu">
    <section class="page-hero"><div class="wrap"><div class="breadcrumbs"><a href="/">Accueil</a> / Réalisations</div><p class="eyebrow">Carnet de chantiers</p><h1>Des réalisations expliquées en détail.</h1><p class="lead">Chaque fiche présente le besoin, les travaux effectués et les photos du chantier. Découvrez mes interventions en rénovation intérieure, <a class="text-link" href="/services/exterieurs">aménagements extérieurs</a>, <a class="text-link" href="/services/maintenance-immobiliere">maintenance immobilière</a> et <a class="text-link" href="/services/petits-travaux">petits travaux</a> autour de Guidel, Lorient et Quimperlé.</p></div></section>
    <section class="section white"><div class="wrap"><div class="realisation-grid">${cards}</div></div></section>
    <section class="cta"><div class="cta-box wrap"><div><h2>Vous avez un projet similaire ?</h2><p>Présentez votre besoin directement à Dorian.</p></div><div class="cta-actions"><a class="btn" href="/contact">Demander un devis</a></div></div></section>
  </main>
  ${footer()}
</body>
</html>`;
}

function renderDetail(entry){
  const linked=serviceLinks(entry);
  const location=entry.city?`<span>Commune : ${esc(entry.city)}</span>`:'';
  const published=entry.date?new Intl.DateTimeFormat('fr-FR',{dateStyle:'long'}).format(new Date(entry.date)):'';
  const date=published?`<span>Publié le ${esc(published)}</span>`:'';
  const sections=(entry.sections||[]).map(section=>`<section class="realisation-section"><h2>${esc(section.title)}</h2>${(section.paragraphs||[]).map(paragraph=>`<p>${esc(paragraph)}</p>`).join('')}</section>`).join('');
  const steps=(entry.steps||[]).length?`<section class="realisation-section"><h2>Travaux réalisés</h2><ul>${entry.steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ul></section>`:'';
  const gallery=(entry.gallery||[]).length?`<section class="realisation-section"><h2>Photos du chantier</h2><div class="realisation-gallery">${entry.gallery.map(photo=>`<figure><img ${responsiveImageAttributes(photo.image,'(max-width: 760px) calc(100vw - 40px), 380px')} alt="${esc(photo.alt||entry.title)}" loading="lazy" decoding="async">${photo.caption?`<figcaption>${esc(photo.caption)}</figcaption>`:''}</figure>`).join('')}</div></section>`:'';
  const localPages={
    Guidel:{slug:'guidel',label:'Guidel'},
    Lorient:{slug:'lorient',label:'Lorient'},
    'Quimperlé':{slug:'quimperle',label:'Quimperlé'},
    Caudan:{slug:'caudan',label:'Caudan'},
    'Hennebont':{slug:'hennebont',label:'Hennebont'},
    'Lanester':{slug:'lanester',label:'Lanester'},
    'Larmor-Plage':{slug:'larmor-plage',label:'Larmor-Plage'},
    'Quéven':{slug:'queven',label:'Quéven'},
    'Ploemeur':{slug:'ploemeur',label:'Ploemeur'},
    'Clohars-Carnoët':{slug:'clohars-carnoet',label:'Clohars-Carnoët'}
  };
  const localPage=localPages[entry.city];
  const localPageBlock=entry.city==='Pont-Scorff'?'<section class="realisation-section"><h2>Travaux à Pont-Scorff</h2><p><a class="text-link" href="/travaux-renovation-pont-scorff">Découvrir les prestations proposées à Pont-Scorff</a>.</p></section>':localPage?`<section class="realisation-section"><h2>Travaux à ${localPage.label}</h2><p>Cette réalisation fait partie des interventions effectuées par Duplessix Multi-Services à ${localPage.label}. <a class="text-link" href="/travaux-renovation-${localPage.slug}">Consulter les prestations et les autres chantiers réalisés à ${localPage.label}</a>.</p></section>`:'';
  const associated=[...linked,...Object.values(services).filter(service=>service.projects?.includes(entry.slug)&&!linked.includes(service))];
  const serviceBlock=`<section class="realisation-services"><h2>Services associés</h2><div class="realisation-service-links">${associated.map(item=>`<a class="btn secondary" href="${item.url}">${esc(item.label)}</a>`).join('')}</div></section>`;
  const seoTitle=entry.seo_title||`${entry.title}${entry.city?` à ${entry.city}`:''} | Duplessix`;
  const seoDescription=entry.seo_description||`${entry.summary}${entry.city?` Chantier réalisé à ${entry.city}.`:''}`;
  const articleSchema={
    '@type':'Article',
    '@id':`${absoluteUrl(pageUrl(entry.slug))}#article`,
    headline:entry.title,
    description:seoDescription,
    image:absoluteUrl(entry.cover),
    datePublished:entry.date,
    dateModified:entry.modified||entry.date,
    inLanguage:'fr-FR',
    ...(entry.city?{contentLocation:{'@type':'Place',name:entry.city}}:{}),
    about:linked.map(item=>({'@type':'Service',name:item.label,url:absoluteUrl(item.url)})),
    author:{'@type':'Person',name:'Dorian Duplessix',url:'https://renovation-guidel.fr/a-propos'},
    publisher:{'@type':'Organization','@id':businessId,name:'Duplessix Multi-Services',url:'https://renovation-guidel.fr/'},
    mainEntityOfPage:{'@type':'WebPage','@id':absoluteUrl(pageUrl(entry.slug))}
  };
  const breadcrumbs=breadcrumbSchema([
    {name:'Accueil',url:'/'},
    {name:'Réalisations',url:'/realisations'},
    {name:entry.title,url:pageUrl(entry.slug)}
  ]);
  return `${head({title:seoTitle,description:seoDescription,canonical:pageUrl(entry.slug),image:entry.cover,type:'article',structuredData:[articleSchema,breadcrumbs]})}
<body>
  ${header()}
  <main id="contenu">
    <section class="page-hero realisation-hero"><div class="wrap"><div class="breadcrumbs"><a href="/">Accueil</a> / <a href="/realisations">Réalisations</a> / ${esc(entry.title)}</div><p class="eyebrow">${esc(linked.map(item=>item.label).join(' · '))}</p><h1>${esc(entry.title)}</h1><p class="lead">${esc(entry.summary)}</p><div class="realisation-meta">${location}${date}</div></div></section>
    <div class="page-layout wrap"><article class="page-copy realisation-detail"><img class="feature-image realisation-cover" ${responsiveImageAttributes(entry.cover,'(max-width: 900px) calc(100vw - 40px), 760px')} alt="${esc(entry.cover_alt||entry.title)}" loading="eager" decoding="async">${sections}${steps}${gallery}${localPageBlock}${serviceBlock}</article><aside class="aside"><h3>Un projet similaire ?</h3><p>Expliquez votre besoin et joignez vos photos après le premier échange.</p><a class="btn" href="/contact">Demander un devis</a><a class="btn secondary" href="/realisations">Toutes les réalisations</a></aside></div>
  </main>
  ${footer()}
</body>
</html>`;
}

function serviceSection(entries,key){
  if(!entries.length)return '';
  const evidence=serviceEvidence[key];
  const proof=evidence?`<div class="service-realisation-proof"><p>${esc(evidence.intro)}</p><ul>${evidence.points.map(point=>`<li>${esc(point)}</li>`).join('')}</ul></div>`:'';
  return `<section class="service-realizations"><h2>Ce que montrent les chantiers réalisés</h2>${proof}<div class="service-realisation-grid">${entries.map(entry=>card(entry,{compact:true})).join('')}</div><a class="text-link service-realisation-all" href="/realisations">Voir toutes les réalisations →</a></section>`;
}

function serviceAreaSection(){
  return `<section class="service-area"><h2>Secteur d’intervention autour de Lorient et Quimperlé</h2><p>Installé à Guidel, Dorian intervient habituellement dans un rayon d’environ 30 kilomètres autour de Guidel, notamment à Lorient et Quimperlé. La faisabilité du déplacement dépend de la nature et du volume des travaux. <a class="text-link" href="/zone-intervention">Consulter les communes couvertes</a>.</p><p>Consultez les interventions locales à <a class="text-link" href="/travaux-renovation-guidel">Guidel</a>, à <a class="text-link" href="/travaux-renovation-lorient">Lorient</a> et les <a class="text-link" href="/travaux-renovation-quimperle">petits travaux et rénovations à Quimperlé</a>.</p></section>`;
}

function serviceFaqSection(entries){
  if(!entries?.length)return '';
  return `<div class="faq"><h2>Questions fréquentes</h2>${entries.map(([question,answer])=>`<details><summary>${esc(question)}</summary><p>${esc(answer)}</p></details>`).join('')}</div>`;
}

async function updateServicePages(entries){
  for(const [key,service] of Object.entries(services)){
    const path=join(distDir,'services',service.file);
    let html=await readFile(path,'utf8');
    html=html.replace(/\/assets\/styles\.css\?v=[^"]+/,'/assets/styles.css?v=audit-1');
    html=html.replace(/<title>[\s\S]*?<\/title>/,`<title>${esc(service.seoTitle)}</title>`);
    html=html.replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${esc(service.seoDescription)}">`);
    html=html.replace(/<meta property="og:title" content="[^"]*">/,`<meta property="og:title" content="${esc(service.seoTitle)}">`);
    html=html.replace(/<meta property="og:description" content="[^"]*">/,`<meta property="og:description" content="${esc(service.seoDescription)}">`);
    html=html.replace(/<meta name="twitter:title" content="[^"]*">/,`<meta name="twitter:title" content="${esc(service.seoTitle)}">`);
    html=html.replace(/<meta name="twitter:description" content="[^"]*">/,`<meta name="twitter:description" content="${esc(service.seoDescription)}">`);
    if(service.heading)html=html.replace(/<h1>.*?<\/h1>/,`<h1>${esc(service.heading)}</h1>`);
    const pageAbsolute=absoluteUrl(service.url);
    const graph=[
      {
        '@type':'Service',
        '@id':`${pageAbsolute}#service`,
        name:service.heading||service.label,
        serviceType:service.label,
        description:service.seoDescription,
        url:pageAbsolute,
        areaServed:serviceAreas(),
        provider:{'@type':'HomeAndConstructionBusiness','@id':businessId,name:'Duplessix Multi-Services',url:'https://renovation-guidel.fr/',telephone:'+33659735020'}
      },
      breadcrumbSchema([
        {name:'Accueil',url:'/'},
        {name:'Services',url:'/#services'},
        {name:service.label,url:service.url}
      ])
    ];
    if(serviceFaqs[key]){
      graph.push({
        '@type':'FAQPage',
        '@id':`${pageAbsolute}#faq`,
        mainEntity:serviceFaqs[key].map(([name,text])=>({
          '@type':'Question',
          name,
          acceptedAnswer:{'@type':'Answer',text}
        }))
      });
    }
    const serviceSchema={
      '@context':'https://schema.org',
      '@graph':graph
    };
    const seoStart='<!-- SEO_STRUCTURED_DATA_DEBUT -->';
    const seoEnd='<!-- SEO_STRUCTURED_DATA_FIN -->';
    const seoBlock=`${seoStart}<script type="application/ld+json">${JSON.stringify(serviceSchema).replace(/</g,'\\u003c')}</script>${seoEnd}`;
    const seoPattern=new RegExp(`${seoStart}[\\s\\S]*?${seoEnd}`);
    html=seoPattern.test(html)?html.replace(seoPattern,seoBlock):html.replace('</head>',`${seoBlock}</head>`);
    const start='<!-- REALISATIONS_LIEES_DEBUT -->';
    const end='<!-- REALISATIONS_LIEES_FIN -->';
    const areaStart='<!-- SERVICE_AREA_DEBUT -->';
    const areaEnd='<!-- SERVICE_AREA_FIN -->';
    const faqStart='<!-- SERVICE_FAQ_DEBUT -->';
    const faqEnd='<!-- SERVICE_FAQ_FIN -->';
    if(serviceFaqs[key]){
      const faqBlock=`${faqStart}${serviceFaqSection(serviceFaqs[key])}${faqEnd}`;
      const faqPattern=new RegExp(`${faqStart}[\\s\\S]*?${faqEnd}`);
      if(faqPattern.test(html))html=html.replace(faqPattern,faqBlock);
      else if(!html.includes('<div class="faq">'))html=html.replace(areaStart,`${faqBlock}${areaStart}`);
    }
    const areaBlock=`${areaStart}${serviceAreaSection()}${areaEnd}`;
    const areaPattern=new RegExp(`${areaStart}[\\s\\S]*?${areaEnd}`);
    html=areaPattern.test(html)?html.replace(areaPattern,areaBlock):html.replace(start,`${areaBlock}${start}`);
    const block=`${start}${serviceSection(entries.filter(entry=>entry.services.includes(key)||service.projects?.includes(entry.slug)),key)}${end}`;
    const pattern=new RegExp(`${start}[\\s\\S]*?${end}`);
    html=pattern.test(html)?html.replace(pattern,block):html.replace('</article>',`${block}</article>`);
    await writeIfChanged(path,html);
  }
}

async function updateSitemap(entries){
  const staticPaths=[
    '/',
    '/a-propos',
    '/realisations',
    '/contact',
    '/zone-intervention',
    '/travaux-renovation-guidel',
    '/travaux-renovation-lorient',
    '/travaux-renovation-quimperle',
    '/travaux-renovation-caudan',
    '/travaux-renovation-clohars-carnoet',
    '/travaux-renovation-ploemeur',
    '/travaux-renovation-queven',
    '/travaux-renovation-larmor-plage',
    '/travaux-renovation-lanester',
    '/travaux-renovation-hennebont',
    '/travaux-renovation-pont-scorff',
    '/plan-du-site',
    '/services/renovation-interieure',
    '/services/renovation-appartement',
    '/services/renovation-salle-deau',
    '/services/enduit-peinture-placo',
    '/services/petits-travaux',
    '/services/exterieurs',
    '/services/maintenance-immobiliere'
  ];
  const staticFiles={
    '/':'index.html',
    '/a-propos':'a-propos.html',
    '/realisations':'realisations.html',
    '/contact':'contact.html',
    '/zone-intervention':'zone-intervention.html',
    '/travaux-renovation-guidel':'travaux-renovation-guidel.html',
    '/travaux-renovation-lorient':'travaux-renovation-lorient.html',
    '/travaux-renovation-quimperle':'travaux-renovation-quimperle.html',
    '/travaux-renovation-caudan':'travaux-renovation-caudan.html',
    '/travaux-renovation-clohars-carnoet':'travaux-renovation-clohars-carnoet.html',
    '/travaux-renovation-ploemeur':'travaux-renovation-ploemeur.html',
    '/travaux-renovation-queven':'travaux-renovation-queven.html',
    '/travaux-renovation-larmor-plage':'travaux-renovation-larmor-plage.html',
    '/travaux-renovation-lanester':'travaux-renovation-lanester.html',
    '/travaux-renovation-hennebont':'travaux-renovation-hennebont.html',
    '/travaux-renovation-pont-scorff':'travaux-renovation-pont-scorff.html',
    '/plan-du-site':'plan-du-site.html',
    '/services/renovation-interieure':'services/renovation-interieure.html',
    '/services/renovation-appartement':'services/renovation-appartement.html',
    '/services/renovation-salle-deau':'services/renovation-salle-deau.html',
    '/services/enduit-peinture-placo':'services/enduit-peinture-placo.html',
    '/services/petits-travaux':'services/petits-travaux.html',
    '/services/exterieurs':'services/exterieurs.html',
    '/services/maintenance-immobiliere':'services/maintenance-immobiliere.html'
  };
  const urls=[];
  for(const path of staticPaths){
    const lastmod=await lastModifiedDate(join(distDir,staticFiles[path]));
    urls.push(`<url><loc>https://renovation-guidel.fr${path}</loc><lastmod>${lastmod}</lastmod></url>`);
  }
  for(const entry of entries){
    const lastmod=`<lastmod>${entry.modified||entry.date||'2026-10-21'}</lastmod>`;
    urls.push(`<url><loc>https://renovation-guidel.fr${pageUrl(entry.slug)}</loc>${lastmod}</url>`);
  }
  const redirectsPath=join(distDir,'_redirects');
  const manual=(await readFile(redirectsPath,'utf8')).split('# Pages HTML générées')[0].trimEnd();
  const routes=[...staticPaths,'/mentions','/merci',...entries.map(entry=>pageUrl(entry.slug))];
  const redirects=routes.map(route=>(route==='/'?'/index':route)+'.html  '+route+'  301!');
  await writeIfChanged(redirectsPath,manual+'\n\n# Pages HTML générées\n'+redirects.join('\n')+'\n');
  const sitemap=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  ${urls.join('\n  ')}\n</urlset>\n`;
  await writeIfChanged(join(distDir,'sitemap.xml'),sitemap);
}

const homeFaq=[
  ['Quels travaux peut réaliser un artisan multiservices ?',
    'Dorian Duplessix intervient pour les petits travaux du quotidien et les projets de rénovation intérieure et extérieure. Ses prestations comprennent la plomberie, la rénovation de salles de bains, les enduits, la peinture, les cloisons sèches, les menuiseries et les aménagements en bois.',
    {'rénovation de salles de bains':services['renovation-salle-deau'].url,'les enduits, la peinture, les cloisons sèches':services['enduit-peinture-placo'].url,'les menuiseries et les aménagements en bois':services.exterieurs.url}],
  ['Acceptez-vous les petits travaux et les dépannages ?',
    'Oui. Vous pouvez solliciter Dorian pour remplacer un robinet, refixer un radiateur, réparer une porte, reprendre un mur abîmé ou remplacer un équipement défectueux. Il étudie chaque demande de petits travaux ou de dépannage selon sa nature et ses disponibilités.',
    {'petits travaux ou de dépannage':services['petits-travaux'].url}],
  ['Peut-on regrouper plusieurs travaux dans un même devis ?',
    'Oui. Vous pouvez regrouper des interventions différentes, par exemple le remplacement d’un siphon, le réglage d’une porte et la pose d’étagères. Indiquez la liste des travaux dès le premier échange pour que Dorian puisse organiser les interventions et limiter les déplacements.'],
  ['Intervenez-vous pour la rénovation d’une maison ou d’un appartement ?',
    'Oui. Dorian réalise des travaux de rénovation intérieure pièce par pièce, de la préparation des sols à la peinture des plafonds, en passant par les cloisons et les équipements sanitaires. Vous pouvez aussi lui confier la remise en état d’un appartement avant d’emménager.',
    {'rénovation intérieure':services['renovation-interieure'].url,'remise en état d’un appartement':services['renovation-appartement'].url}],
  ['Intervenez-vous pour les agences immobilières et les propriétaires bailleurs ?',
    'Oui. Dorian assure la maintenance immobilière, le dépannage en logement occupé et la remise en état entre deux locations. Il organise les interventions avec les agences, les propriétaires et les occupants.',
    {'maintenance immobilière':services['maintenance-immobiliere'].url}],
  ['Pouvez-vous intervenir dans une résidence secondaire en mon absence ?',
    'Oui, après avoir convenu ensemble des travaux et des modalités d’accès au logement. Précisez vos dates de présence et qui peut remettre les clés à Dorian pour préparer une intervention avant votre arrivée ou entre deux séjours.'],
  ['Dans quelles communes intervenez-vous ?',
    'Dorian intervient dans un rayon habituel de 30 km autour de Guidel. Sa zone d’intervention comprend notamment Lorient, Ploemeur, Quéven, Lanester, Hennebont, Larmor-Plage, Quimperlé et Clohars-Carnoët.',
    {'zone d’intervention':'/zone-intervention'}],
  ['Le devis est-il gratuit et comment l’obtenir ?',
    'Oui, le devis est gratuit. Contactez Dorian par téléphone, par e-mail ou via le formulaire du site. Précisez votre commune, les travaux envisagés et vos contraintes de délai. Une visite peut être nécessaire pour établir un devis précis.',
    {'par téléphone':'tel:+33659735020','par e-mail':'mailto:contact@renovation-guidel.fr','formulaire du site':'/contact'}]
];

function homepageFaqSection(){
  const rows=homeFaq.map(([question,answer,links={}])=>{
    let html=esc(answer);
    for(const [label,url] of Object.entries(links)){
      html=html.replace(esc(label),`<a class="text-link" href="${esc(url)}">${esc(label)}</a>`);
    }
    return `<details><summary>${esc(question)}</summary><p>${html}</p></details>`;
  });
  return `<section class="section white" id="faq" aria-labelledby="faq-title"><div class="wrap"><h2 id="faq-title">Questions fréquentes</h2><div class="faq">${rows.join('')}</div></div></section>`;
}

async function updateHomepagePerformance(){
  const path=join(distDir,'index.html');
  let html=await readFile(path,'utf8');
  const section=homepageFaqSection();
  const previous=/<section class="section white" id="faq"[\s\S]*?<\/section>/;
  if(previous.test(html))html=html.replace(previous,section);
  else html=html.replace('<section class="cta">',section+'\n<section class="cta">');
  const homepageTitle='Artisan multiservices, rénovation et petits travaux | Duplessix Multi-Services';
  const homepageDescription='Artisan multiservices basé à Guidel, j’interviens autour de Lorient et Quimperlé pour vos petits travaux, rénovations intérieures, réparations et dépannages. Devis gratuit.';
  html=html
    .replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*"/g,(_,prefix)=>prefix+esc(homepageDescription)+'"')
    .replace(/<title>[^<]*<\/title>/,`<title>${homepageTitle}</title>`)
    .replace(/<meta property="og:title" content="[^"]*">/,`<meta property="og:title" content="${homepageTitle}">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/,`<meta name="twitter:title" content="${homepageTitle}">`)
    .replace('"url":"https://renovation-guidel.fr/assets/brand/logo-duplessix-multi-services.png","width":1254,"height":1254','"url":"https://renovation-guidel.fr/assets/brand/logo-duplessix-multi-services.png","width":384,"height":384')
    .replace(/<h1>Vous savez qui intervient <span>chez vous\.<\/span><\/h1>/,'<h1>Artisan multiservices en <span>rénovation et travaux intérieurs</span></h1>')
    .replace(/<div class="review-track" data-review-track tabindex="0" aria-label="Les 13 avis clients Google">/,'<div class="review-track" data-review-track tabindex="0" role="region" aria-label="Les 13 avis clients Google">')
    .replace(/<div class="stars" aria-label="5 étoiles sur 5">/g,'<div class="stars" role="img" aria-label="5 étoiles sur 5">');
  const preload='<link rel="preload" as="image" href="/assets/photos/dorian-duplessix-768.webp" imagesrcset="/assets/photos/dorian-duplessix-768.webp 768w, /assets/photos/dorian-duplessix.webp 1013w" imagesizes="(max-width: 900px) calc(100vw - 40px), 480px" fetchpriority="high">';
  if(!html.includes('rel="preload" as="image"')){
    html=html.replace('</head>',`${preload}</head>`);
  }
  const seoStart='<!-- SEO_STRUCTURED_DATA_DEBUT -->';
  const seoEnd='<!-- SEO_STRUCTURED_DATA_FIN -->';
  const seoPattern=new RegExp(`${seoStart}<script type="application/ld\\+json">([\\s\\S]*?)<\\/script>${seoEnd}`);
  const seoMatch=html.match(seoPattern);
  if(seoMatch){
    const schema=JSON.parse(seoMatch[1]);
    const business=schema['@graph']?.find(item=>item['@id']===businessId);
    if(business){
      const faqId=absoluteUrl('/')+'#faq';
      schema['@graph']=schema['@graph'].filter(item=>item['@id']!==faqId);
      schema['@graph'].push({
        '@type':'FAQPage','@id':faqId,
        mainEntity:homeFaq.map(([name,text])=>({
          '@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}
        }))
      });
      business.legalName='Dorian Vincent Henry Duplessix';
      business.foundingDate='2022';
      business.description='Dorian Duplessix, artisan multiservices basé à Guidel, intervient pour les particuliers, les bailleurs et les agences dans un rayon habituel de 30 km autour de Guidel.';
      business.areaServed=serviceAreas();
      business.hasOfferCatalog={
        '@type':'OfferCatalog',
        name:'Travaux de rénovation, entretien et dépannage',
        itemListElement:Object.values(services).map(service=>{
          const url=absoluteUrl(service.url);
          return {'@type':'Offer',url,itemOffered:{
            '@type':'Service','@id':url+'#service',url,
            name:service.heading||service.label,serviceType:service.label,
            description:service.seoDescription,provider:{'@id':businessId}
          }};
        })
      };
      business.identifier=[
        {'@type':'PropertyValue',propertyID:'SIREN',value:'912262300'},
        {'@type':'PropertyValue',propertyID:'SIRET',value:'91226230000045'}
      ];
      business.sameAs=[
        'https://maps.google.com/maps?cid=18207711805050334791',
        'https://www.linkedin.com/company/duplessix-multi-services/',
        'https://www.facebook.com/p/Duplessix-Multi-Services-61596894131305/',
        'https://www.pagesjaunes.fr/pros/65647373'
      ];
      const seoBlock=`${seoStart}<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>${seoEnd}`;
      html=html.replace(seoPattern,seoBlock);
    }
  }
  await writeIfChanged(path,html);
}

async function updateAboutIdentity(){
  const path=join(distDir,'a-propos.html');
  let html=await readFile(path,'utf8');
  const seoStart='<!-- SEO_STRUCTURED_DATA_DEBUT -->';
  const seoEnd='<!-- SEO_STRUCTURED_DATA_FIN -->';
  const seoPattern=new RegExp(`${seoStart}<script type="application/ld\\+json">([\\s\\S]*?)<\\/script>${seoEnd}`);
  const seoMatch=html.match(seoPattern);
  if(!seoMatch)return;
  const schema=JSON.parse(seoMatch[1]);
  const person=schema['@graph']?.find(item=>item['@id']==='https://renovation-guidel.fr/a-propos#dorian');
  if(!person)return;
  person.sameAs=['https://fr.linkedin.com/in/dorian-duplessix-5b537bb1/'];
  const seoBlock=`${seoStart}<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>${seoEnd}`;
  html=html.replace(seoPattern,seoBlock);
  await writeIfChanged(path,html);
}

const assetVersions={};
for(const name of ['styles.css','site.js']){
  const bytes=await readFile(join(distDir,'assets',name));
  assetVersions[name]=createHash('sha256').update(bytes).digest('hex').slice(0,12);
}

async function updateSharedAssetVersions(directory=distDir){
  for(const item of await readdir(directory,{withFileTypes:true})){
    const path=join(directory,item.name);
    if(item.isDirectory()){
      await updateSharedAssetVersions(path);
      continue;
    }
    if(!item.name.endsWith('.html'))continue;
    let html=await readFile(path,'utf8');
    let updated=html
      .replace(/\/assets\/(styles\.css|site\.js)(?:\?v=[^"]*)?(?=")/g,(_,name)=>'/assets/'+name+'?v='+assetVersions[name])
      .replace(/(<meta property="og:image" content=")https:\/\/renovation-guidel\.fr\/assets\/brand\/logo-duplessix-multi-services\.png(">)/g,'$1https://renovation-guidel.fr/assets/brand/og-duplessix-multi-services.webp$2')
      .replace(/(<meta name="twitter:image" content=")https:\/\/renovation-guidel\.fr\/assets\/brand\/logo-duplessix-multi-services\.png(">)/g,'$1https://renovation-guidel.fr/assets/brand/og-duplessix-multi-services.webp$2')
      .replace(/<meta name="twitter:card" content="summary">/g,'<meta name="twitter:card" content="summary_large_image">');
    if(updated.includes('og-duplessix-multi-services.webp')){
      updated=updated
        .replace(/<meta property="og:image:width" content="1254">/g,'<meta property="og:image:width" content="1200">')
        .replace(/<meta property="og:image:height" content="1254">/g,'<meta property="og:image:height" content="630">')
        .replace(/<meta property="og:image:alt" content="Logo Duplessix Multi-Services">/g,'<meta property="og:image:alt" content="Dorian Duplessix et plusieurs réalisations de Duplessix Multi-Services">')
        .replace(/<meta name="twitter:image:alt" content="Logo Duplessix Multi-Services">/g,'<meta name="twitter:image:alt" content="Dorian Duplessix et plusieurs réalisations de Duplessix Multi-Services">');
    }
    if(!updated.includes('rel="apple-touch-icon"')){
      updated=updated.replace(/(<link rel="icon"[^>]*>)/,'$1<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">');
    }
    if(updated!==html)await writeIfChanged(path,updated);
  }
}

const files=(await readdir(contentDir)).filter(file=>file.endsWith('.json'));
const entries=[];
for(const file of files){
  const entry=JSON.parse(await readFile(join(contentDir,file),'utf8'));
  if(entry.published===false)continue;
  entry.slug=slugFromFile(file);
  entry.services=Array.isArray(entry.services)?entry.services:[entry.services].filter(Boolean);
  entries.push(entry);
}
entries.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));

await mkdir(outputDir,{recursive:true});
for(const file of await readdir(outputDir)){
  if(file.endsWith('.html'))await unlink(join(outputDir,file));
}
await writeIfChanged(join(distDir,'realisations.html'),renderListing(entries));
for(const entry of entries){
  await writeIfChanged(join(outputDir,`${entry.slug}.html`),renderDetail(entry));
}
await updateServicePages(entries);
await updateSitemap(entries);
await updateHomepagePerformance();
await updateAboutIdentity();
await updateSharedAssetVersions();
console.log(`Réalisations générées : ${entries.length}`);
