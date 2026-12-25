/* Le Bureau des ombres trouvées — l'histoire, entièrement modifiable ici.
 * Une réplique seule est dite par le personnage joué. s = état, s.f = drapeaux.
 * Coordonnées en pixels du décor (hauteur 180). at : où se placer pour agir.
 */
(function (root) {
  'use strict';
  const say = (w) => (t) => ({ say: w, t });
  const O = say('odile'), M = say('ombre'), Z = say('soizic'), T = say('theodule'), B = say('barnabe'), N = say('narr'), G = say('goeland');
  const set = (...k) => ({ set: k }), give = (i) => ({ give: i }), drop = (i) => ({ drop: i }), sfx = (x) => ({ sfx: x });
  const has = (s, i) => s.inv.odile.includes(i) || s.inv.ombre.includes(i);

  const PAIRES = ['en écaille, très sévères', 'papillon, vertes, à strass', 'rondes et rouges', 'un monocle'];

  const items = {
    coupe: { n: 'coupe-papier', look: "Mon coupe-papier. Il a ouvert plus de réclamations que de lettres d'amour." },
    ficelle: { n: 'ficelle', look: "Trois mètres de ficelle à rôti. Quelqu'un tenait vraiment à ce que ce carton reste fermé." },
    lanterne0: { n: 'lanterne vide', look: "Une lanterne de marin. Il manque la bougie, et sans doute le marin." },
    bougie: { n: "bougie d'anniversaire", look: "Elle a la forme d'un 7. Quelqu'un, quelque part, a eu 0 an." },
    lanterne1: { n: 'lanterne éteinte', look: "Une lanterne avec une bougie. Il ne manque plus que du feu." },
    lanterne: { n: 'lanterne allumée', look: { odile: "Une petite flamme qui danse. Mon ombre de compagnie adore." } },
    formulaire: { n: (s) => 'formulaire 27-B' + (s.f.stamped && s.f.signed ? ' complet' : s.f.stamped ? ' tamponné' : s.f.signed ? ' signé' : ''),
      look: (s) => s.f.stamped && s.f.signed ? "Tamponné, signé. C'est presque émouvant."
        : ["Formulaire 27-B, « Circulation nocturne à des fins de restitution ».", s.f.stamped ? "Il ne manque que la signature d'un témoin." : s.f.signed ? "Signé par un témoin. Il manque mon tampon." : "Il faut mon tampon, et la signature d'un témoin."] },
    tampon: { n: (s) => (s.f.inked ? 'tampon encré' : 'tampon sec'), look: (s) => s.f.inked ? "Il sent la marée, mais il tamponne." : ["Mon tampon officiel. Sec comme un biscuit de mer.", "Il faudrait de l'encre.", set('knowInk')] },
    encre: { n: 'encre de seiche', look: "Un petit pot d'encre de seiche. Très noire, très fraîche, très insistante." },
    lunettes: { n: (s) => 'lunettes (' + PAIRES[s.f.paire] + ')', look: (s) => 'Des lunettes : ' + PAIRES[s.f.paire] + '.' },
    aimant: { n: 'aimant homard', look: "Un aimant de réfrigérateur en forme de homard. Le réfrigérateur devait être immense." },
    canne: { n: 'homard au bout du fil', look: "Un homard magnétique au bout d'une ficelle. Je tiens là un brevet." },
    clegrille: { n: 'clé de la grille', look: "La clé de la jetée. Elle a connu un goéland, la vase et un homard." },
    bouteille: { n: 'bouteille à la mer', look: ["Une bouteille avec un message. L'étiquette dit : « À remettre à celui qui allume ».", "On a cherché longtemps. On avait même pensé à un incendiaire."] },
    ombrecle: { by: 'ombre', n: "ombre de clé", look: "Fine, dentelée, un peu froide. L'ombre d'une clé." },
    ombrechat: { by: 'ombre', n: "ombre de chat", look: "Elle ronronne. C'est très gênant pour ma réputation." },
    ombremanivelle: { by: 'ombre', n: "ombre de manivelle", look: "Lourde, pour une ombre. On sent le travail bien fait." },
  };

  const combine = {
    'bougie+lanterne0': [drop('bougie'), drop('lanterne0'), give('lanterne1'), sfx('ok'), "Et voilà. Un 7 dans une lanterne. Reste à l'allumer."],
    'aimant+ficelle': [drop('aimant'), drop('ficelle'), give('canne'), sfx('ok'), "Un homard en laisse. Je suis contente que personne ne regarde."],
    'encre+tampon': [drop('encre'), set('inked'), sfx('ok'), "Mon tampon revit !"],
    'formulaire+tampon': (s) => s.f.stamped ? "Un seul tampon suffit. Deux, ce serait de l'orgueil."
      : s.f.inked ? [set('stamped'), sfx('stamp'), "TCHAC. Ah, ce bruit. Vingt-six ans de métier et toujours le frisson."]
        : [set('knowInk'), "Rien. Le tampon est complètement sec. Il me faut de l'encre."],
    'coupe+ficelle': "J'ai besoin d'une ficelle, pas de deux moitiés de ficelle.",
    'bougie+lanterne1': "Une bougie suffit.",
    'encre+formulaire': "Renverser de l'encre dessus n'a jamais compté comme un tampon. J'ai vérifié.",
  };

  const fallback = {
    odile: {
      look: ["Rien à signaler. Je le signale quand même."],
      take: ["Ça ne m'appartient pas. C'est toute l'idée de mon métier.", "Il me faudrait une charrette. Et une excuse.", "Je préfère que ça reste là où je sais que c'est."],
      use: ["Je ne vois pas bien comment.", "J'y toucherais bien, mais dans quel but ?", "Ce n'est pas prévu par le règlement."],
      talk: ["Il ne répond pas. J'ai l'habitude, j'ai travaillé à la mairie."],
      with: ["Non, ces deux-là n'ont rien à se dire.", "J'ai connu de meilleures idées. J'en ai même eu.", "Si je fais ça, il faudra remplir un constat.", "Ça ne donnerait rien de bon."],
    },
    ombre: {
      look: ["Une chose. Avec des bords. Passionnant."],
      take: ["Je n'emporte que les ombres. Et celle-ci ne me fait pas envie.", "Son ombre est accrochée trop solidement.", "Mes doigts passent au travers. Ça chatouille."],
      use: ["Je suis plate. Il faut ajuster tes attentes.", "J'appuie. Rien. Je suis une ombre, je te rappelle."],
      talk: ["Je ne parle pas aux meubles. Sauf aux armoires, elles ont du caractère."],
      with: ["Les deux ombres se superposent. C'est joli. C'est inutile.", "Non.", "Même dans le noir, ça ne marche pas."],
    },
  };

  /* ----------------------------------------------------------- Lieux */
  const rooms = {
    bureau: {
      n: 'Le bureau', w: 420,
      spots: [
        { id: 'porte', n: 'porte du quai', x: 14, y: 54, w: 38, h: 76, at: [36, 148], exit: 'quai', to: [50, 150],
          no: { odile: (s) => s.f.doorOpen ? null : [set('knowDoor'), "Fermée de l'extérieur. Théodule boucle tout le port à minuit, moi comprise.", "Il accroche la clé dehors, à un clou. Il appelle ça la sécurité.",
            s.team ? M("Il y a un jour sous la porte. Un jour très mince. Exactement ma taille.") : null] },
          look: { odile: (s) => s.f.doorOpen ? "La porte est ouverte. L'air sent l'algue et la mauvaise idée." : "La porte du quai. Sous le battant passe un filet d'air.", ombre: "Une porte. Pour vous, un obstacle. Pour moi, une suggestion." },
          use: { odile: (s) => s.f.doorOpen ? "Elle est déjà ouverte." : [set('knowDoor'), "Fermée de l'extérieur. La clé est dehors, à son clou."], ombre: (s) => s.f.doorOpen ? "Déjà ouverte. Grâce à qui ?" : "Je n'ai pas de poids. Mais je peux passer dessous." },
          with: { ombrecle: [{ sfx: 'key' }, "Une ombre de clé, dans une ombre de serrure…", { wait: 500 }, sfx('ok'), set('doorOpen'), drop('ombrecle'), N('Clac.'),
            O("Mais… ça ne devrait pas marcher !"), M("Ne le dis pas trop fort, la porte pourrait t'entendre.")] } },
        { id: 'fenetre', n: 'fenêtre', x: 64, y: 38, w: 44, h: 48, at: [86, 148],
          look: { odile: "Du brouillard. D'habitude, le phare le balaie toutes les douze secondes. Ce soir, rien.", ombre: "Il fait noir. Trop noir. Dans le noir complet, je n'existe pas, tu sais." },
          use: { odile: "Elle est bloquée depuis 1974. J'ai le dossier." } },
        { id: 'poele', n: 'poêle', x: 116, y: 80, w: 32, h: 54, at: [130, 148],
          look: { odile: "Mon vieux poêle. Il ronfle plus fort que l'ancien directeur.", ombre: "Ah, du feu. Ça bouge, ça vit. Voilà une lumière qui a de l'éducation." },
          use: { odile: "Le feu a déjà pris. Il me faudrait quelque chose à allumer." },
          with: { lanterne1: [sfx('fire'), drop('lanterne1'), give('lanterne'), "Une petite flamme, bien à l'abri. Elle fait danser toute la pièce."],
            lanterne0: "Elle est vide. Il lui faut une bougie d'abord.", bougie: "Elle fondrait dans mes doigts. Il lui faut un abri.",
            formulaire: "Brûler un 27-B ? Même en pensée, c'est une faute professionnelle." } },
        { id: 'gateau', n: "gâteau d'anniversaire", x: 164, y: 32, w: 24, h: 18, at: [176, 148],
          look: { odile: (s) => ["Gâteau d'anniversaire, trouvé dans un car en 1987. Personne ne l'a réclamé.", s.f.gotBougie ? "Il a perdu sa bougie, mais gagné en dignité." : "Il a encore sa bougie."] , ombre: "Son ombre est plus appétissante que lui." },
          take: { odile: (s) => s.f.gotBougie ? "Le reste du gâteau est désormais classé monument historique." : [set('gotBougie'), give('bougie'), "Je prends juste la bougie. Le gâteau, lui, a l'air de me regarder."] },
          use: { odile: "Le manger ? J'ai un métier, pas une assurance." } },
        { id: 'lanterne', n: 'lanterne', if: (s) => !s.f.gotLanterne, x: 198, y: 26, w: 16, h: 24, at: [206, 148],
          look: { odile: "Une lanterne de marin, perdue au bal des pompiers. Elle est vide.", ombre: "Une maison pour petite flamme." },
          take: { odile: [set('gotLanterne'), give('lanterne0'), "Je l'emprunte. J'inscris « emprunt » dans ma tête."] } },
        { id: 'bouteille', n: 'bouteille', if: (s) => !s.f.gotBouteille, x: 246, y: 32, w: 28, h: 18, at: [258, 148],
          look: { odile: ["Une bouteille à la mer, avec un message. Repêchée il y a trente ans.", "L'étiquette dit : « À remettre à celui qui allume ». On n'a jamais su qui c'était."], ombre: "Un message enfermé dans une bouteille. Je compatis, j'ai connu le carton." },
          take: { odile: [set('gotBouteille'), give('bouteille'), "Trente ans d'étagère. Prenons un peu l'air, toutes les deux."] } },
        { id: 'lunettes', n: 'lunettes perdues', x: 162, y: 62, w: 72, h: 16, at: [198, 148],
          look: { odile: "Quarante-trois paires de lunettes. Leurs propriétaires ne les cherchent pas : ils ne voient pas où chercher.", ombre: "Quarante-trois regards vides. Je me sens chez moi." },
          take: { odile: (s) => s.f.glasses ? "Soizic a retrouvé les siennes. Plus que quarante-deux."
            : !s.f.knowGlasses ? "Laquelle, et pour qui ? Je ne rends pas des lunettes au hasard. Sauf le lundi."
              : ["Soizic a perdu les siennes. Voyons, lesquelles prendre ?", { choose: PAIRES.map((p, i) => ({ t: p[0].toUpperCase() + p.slice(1), do: [{ val: { paire: i } }, give('lunettes'), "Prenons celles-là."] })) }] } },
        { id: 'aimant', n: 'homard', if: (s) => !s.f.gotAimant, x: 246, y: 58, w: 28, h: 20, at: [260, 148],
          look: { odile: "Un homard rouge. Ah non, c'est un aimant de réfrigérateur. Très puissant : il a gardé trois de mes trombones.", ombre: "Même son ombre pince." },
          take: { odile: [set('gotAimant'), give('aimant'), "Viens par là, toi. Aïe. Il s'est collé à mon trousseau."] } },
        { id: 'jambe', n: 'jambe de bois', x: 168, y: 84, w: 14, h: 28, at: [176, 148],
          look: { odile: "Une jambe de bois. Je me demande toujours comment il est rentré chez lui.", ombre: "Une ombre de jambe. J'en ai déjà deux." },
          use: { odile: "J'en ai déjà deux, et elles fatiguent." } },
        { id: 'helicon', n: 'hélicon', x: 196, y: 82, w: 34, h: 30, at: [212, 148],
          look: { odile: "Un hélicon. Oublié dans le train de 8 h 12. Tout le wagon a prétendu n'avoir rien remarqué.", ombre: "Dedans, il fait délicieusement sombre." },
          use: { odile: [sfx('horn'), "POUEEET.", "Pardon. Vingt-six ans que je me retenais."] } },
        { id: 'dentier', n: 'dentier', x: 246, y: 94, w: 24, h: 18, at: [258, 148],
          look: { odile: "Un dentier dans un verre. Certains soirs, il a l'air de vouloir dire quelque chose.", ombre: "Il me sourit. Enfin quelqu'un de poli." },
          talk: { odile: "Alors, la journée ? … Oui. Comme d'habitude." } },
        { id: 'classeur', n: 'classeur à formulaires', x: 298, y: 70, w: 30, h: 60, at: [312, 148],
          look: { odile: "Mes formulaires, de 1-A à 412-Z. Le 27-B autorise la circulation nocturne pour rendre un objet.", ombre: "Tant de cases. Et pas une seule pour les ombres." },
          take: { odile: (s) => s.f.gotForm ? "J'ai déjà mon 27-B. En prendre deux serait de la gourmandise." : [set('gotForm'), give('formulaire'), "Un formulaire 27-B, vierge. Il sent le papier neuf et l'espoir."] },
          use: { odile: (s) => s.f.gotForm ? "J'ai déjà ce qu'il me faut." : [set('gotForm'), give('formulaire'), "Un formulaire 27-B, vierge. On ne sait jamais."] } },
        { id: 'carton', n: 'carton', x: 350, y: 80, w: 34, h: 24, at: [366, 150],
          look: { odile: (s) => s.f.boxOpen ? "Vide. Il reste une odeur d'huile de lampe." : ["Trouvé devant la porte ce soir. Il y a un mot : « Trouvé sur la jetée. Attention, elle râle. »", "Il est ficelé comme un rôti. Et il bouge."], ombre: "Ma prison. Deux étoiles." },
          take: { odile: (s) => s.f.boxOpen ? "Un carton vide, ça se garde. Mais pas dans mes poches." : "Il gigote trop. Il faut d'abord voir ce qu'il y a dedans." },
          use: { odile: (s) => s.f.boxOpen ? "Il est vide." : "Ce nœud est bien trop serré pour mes doigts. Il faudrait le couper." },
          talk: { odile: (s) => s.f.boxOpen ? null : ["Il y a quelqu'un ?", M("Non !")] },
          with: { coupe: (s) => s.f.boxOpen ? "C'est déjà fait." : [
            "Un coup sec, et…", sfx('cut'), { wait: 300 }, set('boxOpen'), { fx: 'pop' }, sfx('pop'),
            M("ENFIN ! Trois nuits ! Trois nuits dans un carton qui sent le hareng !"),
            O("Une ombre. On m'a rapporté une ombre."),
            M("Bravo. Quel œil. Et baisse cette lampe, on se croirait chez le dentiste !"),
            give('ficelle'), O("Bon. Je garde la ficelle, et je garde mon calme. À qui êtes-vous ?"),
            M("À personne ! Je me suis perdue toute seule, comme une grande."),
            O("Tout ce qui est perdu a un propriétaire. C'est l'article premier.")] } },
        { id: 'coupe', n: 'coupe-papier', if: (s) => !s.f.gotCoupe, x: 336, y: 94, w: 14, h: 9, at: [344, 150],
          look: { odile: "Mon coupe-papier. Il coupe aussi les conversations." }, take: { odile: [set('gotCoupe'), give('coupe'), "Toujours utile."] } },
        { id: 'tampon', n: 'tampon', if: (s) => !s.f.gotTampon, x: 387, y: 90, w: 12, h: 14, at: [388, 150],
          look: { odile: "Mon tampon officiel. L'encre a séché, l'autorité demeure.", ombre: "Ils adorent taper sur du papier avec ça." }, take: { odile: [set('gotTampon'), give('tampon'), "Une fonctionnaire sans tampon, c'est juste une dame qui dort mal."] } },
        { id: 'lampe', n: 'lampe de bureau', x: 400, y: 66, w: 18, h: 38, at: [396, 150],
          look: { odile: "Ma lampe de bureau. Trop blanche, trop forte. Elle a été choisie en commission.", ombre: "Cette lampe est une agression." },
          use: { odile: (s) => s.f.boxOpen && !s.team ? ["Si je l'éteins, il fera noir complet.", M("Surtout pas ! Dans le noir, je disparais. Il me faut une flamme. Petite. Qui bouge.")] : "Si je l'éteins, je ne verrai plus mes erreurs." } },
        { id: 'pnjombre', n: "l'ombre", person: true, if: (s) => s.f.boxOpen && !s.team, x: 300, y: 26, w: 34, h: 42, at: [300, 150],
          look: "Une ombre d'homme, avec une casquette et une pipe. Il lui manque l'homme.",
          talk: [{ talk: 'ombre0' }], take: "On n'attrape pas une ombre. On la convainc.",
          with: {
            lanterne: [M("Oh. Une flamme. Une vraie, une petite, qui tremble."), O("Vous pourriez vivre dans sa lumière, le temps qu'on retrouve votre propriétaire."),
              M("Je viens. Pour la flamme. Pas pour toi."), { team: [330, 152] }, sfx('join'),
              N("L'Ombre se joint à toi. Le bouton avec son visage permet de passer de l'une à l'autre."),
              M("Je te préviens : je ne porte rien. Je n'emporte que l'ombre des choses. Mais je passe partout.")],
            lanterne1: M("Une lanterne éteinte. Tu m'offres une chambre sans fenêtre."), lanterne0: M("C'est vide. Comme mon carton. Quelle délicatesse."), bougie: M("Pas mal, mais elle ne brûle pas.") } },
      ],
    },

    quai: {
      n: 'Le quai', w: 560,
      enter: (s) => s.who === 'ombre' && !s.f.doorOpen && !s.f.quaiOmbre ? [set('quaiOmbre'), "Dehors. L'air libre. Et la clé, là, à son clou. Trop lourde pour moi, évidemment."]
        : s.f.doorOpen && s.who === 'odile' && !s.f.quaiVu ? [set('quaiVu'), O("Port-Lanvec, une heure du matin. Pas un chat."), M("Il y en a un au café. Je l'ai senti."), O("Votre carton vient de la jetée. Il faut aller voir de ce côté-là.")] : null,
      spots: [
        { id: 'porte', n: 'mon bureau', x: 28, y: 60, w: 36, h: 72, at: [46, 146], exit: 'bureau', to: [46, 152],
          look: { odile: "« Bureau des objets trouvés ». Fermé la nuit, comme si on ne perdait rien la nuit.", ombre: "Le bureau. J'y ai laissé un carton." } },
        { id: 'cle', n: 'clé au clou', x: 68, y: 84, w: 14, h: 22, at: [74, 146],
          look: { odile: "La clé de mon bureau, accrochée dehors. La sécurité selon Théodule.", ombre: "Une vraie clé, en vrai fer. Sous elle, sur le mur, son ombre pend un peu." },
          take: { odile: "Si je la prends, Théodule fera un rapport. Il écrit très petit et très longtemps.",
            ombre: (s) => s.f.doorOpen ? "Son ombre a déjà servi. Laissons-la repousser." : has(s, 'ombrecle') ? "J'ai déjà son ombre." : [give('ombrecle'), sfx('shadow'), "La clé reste au clou. Moi, je prends seulement son ombre."] } },
        { id: 'cafe', n: 'café « Au Congre debout »', x: 148, y: 60, w: 36, h: 72, at: [166, 146], exit: 'cafe', to: [40, 150],
          look: { odile: "« Au Congre debout ». On entend une chanson. On l'entend même beaucoup.", ombre: "Des gens, du bruit, de la chaleur. Beurk." } },
        { id: 'vitre', n: 'vitrine', x: 194, y: 74, w: 48, h: 36, at: [218, 146],
          look: (s) => s.f.jukeOff ? "De la lumière, et un silence délicieux." : "On voit Soizic derrière son comptoir, les mains sur les oreilles." },
        { id: 'eau', n: 'eau du port', x: 262, y: 116, w: 70, h: 18, at: [300, 146],
          look: { odile: (s) => s.f.keyFell && !s.f.gotKey ? "Quelque chose brille au fond, à deux mètres. La clé de la grille !" : "Noire, froide, avec un peu de gasoil. Le charme du littoral.", ombre: (s) => s.f.keyFell && !s.f.gotKey ? "La clé est au fond. Et l'eau noie les ombres, ne compte pas sur moi." : "Je flotte très bien, mais je n'aime pas les vagues. Elles me plissent." },
          take: (s) => s.f.keyFell && !s.f.gotKey ? { odile: "Trop profond pour mon bras. Il faudrait quelque chose de long, qui attire le métal.", ombre: "L'eau trouble mange les ombres. Trouve autre chose." }[s.who] : null,
          use: { odile: "Un bain de minuit ? J'ai passé l'heure. Et l'âge. Et l'envie." },
          with: {
            canne: (s) => s.f.keyFell ? [sfx('splash'), { wait: 500 }, "Allez, mon homard… à droite… Ça colle !", set('gotKey'), drop('canne'), give('clegrille'), sfx('ok'), "Une clé, un peu de vase, et un crabe vexé. Le homard reste avec le crabe. Ils ont l'air heureux."] : "Il n'y a rien à pêcher. Pour l'instant.",
            aimant: "Si je le lâche, il coule. Il lui faut un fil.", ficelle: "Une ficelle toute seule n'attrape que l'humidité.", bouteille: "La remettre à la mer ? Elle a mis trente ans à en sortir." } },
        { id: 'bitte', n: "bitte d'amarrage", x: 270, y: 134, w: 18, h: 14, at: [290, 156],
          look: { odile: "Une bitte d'amarrage. Oui, c'est le mot exact. On ne rit pas.", ombre: "Personne n'est amarré ce soir. Il manque un bateau." } },
        { id: 'reverbere', n: 'réverbère', x: 340, y: 42, w: 14, h: 100, at: [360, 148],
          look: { odile: "Le seul réverbère du quai. Il projette des ombres immenses sur le brouillard.", ombre: "Ça tape fort. Une petite ombre devant cette lampe devient géante sur le brouillard." },
          with: { ombrechat: 'CHAT' } },
        { id: 'goeland', n: 'goéland', person: true, if: (s) => !s.f.keyFell, x: 334, y: 12, w: 28, h: 26, at: [360, 148],
          look: { odile: ["Jean-Pierre, le goéland. Il tient une clé dans son bec, et une vieille rancune dans l'œil.", set('knowKey')], ombre: "Un goéland. Il n'a peur de rien, sauf peut-être de ce qui ronronne." },
          talk: { odile: ["Jean-Pierre, rends cette clé.", G("Krrrâ."), "Il a dit non. Avec mépris."], ombre: ["Bouh.", G("Krâ ?"), "Il n'est pas impressionné par ma silhouette. Il faudrait une silhouette… plus féline."] },
          take: { odile: "Il est à quatre mètres de haut et il mord.", ombre: "Son ombre se débat. Laisse tomber." },
          with: { ombrechat: 'CHAT', '*': { odile: "Lui lancer ça ? Il me le renverrait." } } },
        { id: 'barques', n: 'barques', x: 368, y: 104, w: 58, h: 22, at: [400, 146],
          look: { odile: "La Mouette rieuse et Le Remboursement. Il manque La Tête de mule, le bateau de Yann.", ombre: "Des bateaux qui dorment. Je les envie." } },
        { id: 'theodule', n: 'Théodule', person: true, x: 432, y: 88, w: 26, h: 60, at: [416, 152],
          look: { odile: "Théodule Prigent, maître de port. Il repasse ses lacets.", ombre: "Raide, sec, boutonné. Même son ombre est au garde-à-vous." },
          talk: [{ talk: 'theodule' }], take: "Il est réglementairement attaché à son poste.",
          with: { formulaire: 'FORM', clegrille: T("Ma clé ! Enfin, la clé de la commune. Vous pouvez la garder, si vous avez une autorisation."),
            tampon: T("Bel objet. Mais on tamponne un formulaire, pas un fonctionnaire."), bouteille: T("« Celui qui allume »… Ça me dit quelque chose. Mais il y a trois nuits que plus rien ne s'allume, ici."),
            ombrechat: "Il éternue. Allergique aux chats, même en ombre." } },
        { id: 'grille', n: 'grille de la jetée', x: 498, y: 68, w: 44, h: 74, at: [508, 150], exit: 'phare', to: [56, 152],
          no: (s) => s.f.gateOpen ? null : s.who === 'ombre' ? [set('knowGate'), "Ce réverbère m'aveugle, et derrière, c'est le noir complet. Sans la lanterne, je m'efface. Il faut qu'Odile passe aussi."]
            : [set('knowGate'), T("Halte ! La jetée est interdite. Le phare est éteint, on n'y voit goutte."), "Il faudrait d'abord s'entendre avec Théodule."],
          look: { odile: (s) => s.f.gateOpen ? "La grille est ouverte. Au bout, le phare." : "La grille de la jetée. Au bout, il y a le phare, éteint.", ombre: "La jetée. Je… non, rien. Le vent." },
          take: "Elle est scellée dans la digue depuis 1911.",
          with: { clegrille: (s) => s.f.passOK ? [sfx('key'), { wait: 300 }, set('gateOpen'), drop('clegrille'), sfx('ok'), "Ouvert !", T("Je note : grille ouverte à 2 h 14. Avec grincement.")] : T("Tut tut tut. Avoir la clé, c'est bien. Avoir le droit, c'est un 27-B."),
            formulaire: "Une grille ne sait pas lire. Théodule, si." } },
        { id: 'phare', n: 'phare', x: 470, y: 26, w: 26, h: 78, at: [470, 146],
          look: { odile: "Le phare de Barnabé. Éteint depuis trois nuits. Je n'avais même pas remarqué.", ombre: "Il est éteint. C'est… c'est bien fait pour lui. Enfin, je dis ça au hasard." } },
      ],
    },

    cafe: {
      n: 'Au Congre debout', w: 420,
      enter: (s) => s.f.cafeVu ? null : [set('cafeVu'), Z(s.who === 'ombre' ? "Qui est là ? J'y vois rien et j'entends pire !" : "Odile ! Parle fort ! Trois jours que cette machine chante la même chanson !")],
      spots: [
        { id: 'porte', n: 'porte du quai', x: 10, y: 56, w: 38, h: 76, at: [32, 148], exit: 'quai', to: [166, 148], look: "Le quai, le brouillard, le froid. Rien ne presse." },
        { id: 'juke', n: 'juke-box', x: 68, y: 58, w: 42, h: 74, at: [92, 150],
          look: { odile: (s) => s.f.jukeOff ? "Muet. Il a presque l'air soulagé." : ["Il joue « La Valse du bulot », en boucle, depuis trois jours.", "Le bouton d'arrêt a été mangé par quelqu'un. Il est branché derrière, contre le mur."], ombre: (s) => s.f.jukeOff ? "Une bonne chose de faite." : "Cette valse me donne des ondulations." },
          use: { odile: (s) => s.f.jukeOff ? "Ah non, pas une deuxième fois." : "J'appuie sur tout. Il chante plus fort. Il faudrait atteindre la prise, derrière." },
          take: { ombre: "Son ombre pèse un âne mort. Mais derrière, il y a quelque chose de plus petit." } },
        { id: 'prise', n: 'prise électrique', x: 111, y: 112, w: 12, h: 14, at: [122, 148],
          look: { odile: (s) => s.f.jukeOff ? "Branchée, et pourtant plus rien n'y croit." : "La prise du juke-box, coincée entre le meuble et le mur. L'espace fait deux centimètres.", ombre: "Une prise, dans un tout petit espace. Je suis faite pour ça." },
          take: { odile: "Mon bras ne passe pas. Il faudrait être plate. Très plate.",
            ombre: (s) => s.f.jukeOff ? "Son ombre est déjà sous le tapis." : [sfx('shadow'), "Je me glisse… Je prends l'ombre de la prise… et hop.", { wait: 400 }, set('jukeOff'), sfx('off'), { wait: 700 },
              N("Silence. Un silence épais, moelleux, presque comestible."), Z("Il s'est tu. IL S'EST TU ! Je ne sais pas qui a fait ça, mais je lui dois un verre !"), M("Une prise sans ombre n'est plus branchée à rien de sérieux.")] },
          use: { odile: "Mon bras ne passe pas. Il faudrait être plate. Très plate.", ombre: "Débrancher, il faut des muscles. Mais je peux prendre son ombre." } },
        { id: 'photo', n: 'photo encadrée', x: 132, y: 44, w: 30, h: 28, at: [146, 148],
          look: { odile: (s) => [set('photo'), "Soizic et Yann, le jour du baptême de La Tête de mule.", "Elle rit, il est trempé. Elle porte des lunettes rondes, toutes rouges."], ombre: "Deux personnes et leurs deux ombres, bien attachées. C'est mignon. C'est agaçant." } },
        { id: 'chat', n: 'Amiral, le chat', person: true, x: 156, y: 112, w: 36, h: 22, at: [174, 150],
          look: { odile: "Amiral. Six kilos de chat, dont cinq de mépris.", ombre: "Il dort. Son ombre dort aussi, un peu moins profondément." },
          talk: { odile: ["Bonsoir, Amiral.", N("Une oreille bouge. C'est un honneur.")], ombre: "Il a ouvert un œil. Il me voit. Ils nous voient toujours." },
          take: { odile: "J'ai essayé une fois. J'ai encore la marque, et lui le souvenir.", ombre: (s) => has(s, 'ombrechat') ? "Je l'ai déjà. Elle ronronne." : s.f.keyFell ? "Laissons-lui son ombre. Elle a bien travaillé." : [sfx('shadow'), give('ombrechat'), "Doucement… Voilà. Il a gardé le chat, j'ai pris l'ombre. Elle est toute chaude."] } },
        { id: 'ardoise', n: 'ardoise', x: 196, y: 58, w: 26, h: 36, at: [206, 148],
          look: { odile: "« Plat du jour : seiche dans son encre. Plat d'hier : pareil. » Il doit y avoir de l'encre en cuisine.", ombre: "De l'encre. Enfin une cuisine qui me ressemble." } },
        { id: 'soizic', n: 'Soizic', person: true, x: 280, y: 52, w: 34, h: 46, at: [286, 152],
          look: { odile: (s) => s.f.glasses ? "Soizic, avec ses lunettes. Elle redécouvre son café, et elle a des remarques." : "Soizic, la patronne. Elle plisse les yeux et sert du cidre à un porte-manteau.", ombre: "Elle n'a pas peur de moi. Elle me prend pour un client." },
          talk: [{ talk: 'soizic' }],
          with: { lunettes: 'LUN', formulaire: 'SIGN', tampon: (s) => s.f.inked ? Z("Il sent bon, ton tampon.") : [set('knowInk'), { talk: 'soizic' }],
            bouteille: Z("« Celui qui allume »… Le gaz ? Le feu ? Ou alors quelque chose de plus grand. Et de plus haut."), lanterne: Z("Jolie flamme. Yann en a une pareille à bord."), ombrechat: Z("Amiral ? Tu es bien maigre, aujourd'hui.") } },
        { id: 'radio', n: 'radio de bord', x: 362, y: 78, w: 28, h: 20, at: [366, 152],
          look: { odile: ["La radio de Soizic. Un grésillement, puis une voix : « …mule… brouillard… on tourne en rond… plus de phare… »", "C'est Yann. Il ne retrouve pas le port."], ombre: "« Plus de phare… » Hm. Baisse le son." },
          use: { odile: ["Yann ? Ici Odile !", N("« …dile ? …vois rien… rallumez… »"), "On va faire notre possible."] } },
      ],
    },

    phare: {
      n: 'Le phare', w: 400,
      enter: (s) => s.f.phareVu ? null : [set('phareVu'), { wait: 400 }, O("Il y a quelqu'un ?"), B("Non. Et je ne reçois pas."), M("Oh non. Pas lui."),
        O("Vous vous connaissez ?"), M("Pas du tout."), B("Jamais vue."), O("La même casquette. La même pipe. La même mauvaise foi."), O("Monsieur Barnabé, je crois que j'ai quelque chose à vous rendre.")],
      spots: [
        { id: 'trappe', n: 'escalier', x: 18, y: 104, w: 48, h: 34, at: [56, 152], exit: 'quai', to: [496, 150], look: "Deux cent douze marches. Je les ai comptées à voix haute, avec des gros mots." },
        { id: 'lentille', n: 'grande lentille', x: 160, y: 22, w: 80, h: 78, at: [150, 152],
          look: { odile: [set('plaque'), "Une lentille énorme, taillée comme un diamant. Il y a une petite plaque : « Joséphine, 1863 ».", "Il lui a donné un nom."], ombre: "Je l'ai vue tourner toutes les nuits. Elle a un nom… Trois nuits dans un carton, et ma mémoire s'effiloche. Odile saura lire la plaque." },
          use: "Elle ne tourne pas toute seule. Il y a un mécanisme, dessous.", take: "Elle pèse deux tonnes. Même son ombre me fait mal au dos." },
        { id: 'bruleur', n: 'brûleur', x: 190, y: 100, w: 20, h: 14, at: [176, 152],
          look: { odile: "La lampe du phare. Il y a de l'huile. Il ne manque qu'une flamme.", ombre: "C'est là que tout commence. Une flamme, et le monde entier a une ombre." },
          use: { odile: "Il me faut du feu." },
          with: { lanterne: (s) => !(s.f.reconnu && s.f.convaincu) ? B("Touchez pas à ma lampe ! C'est moi le gardien, même quand je ne garde rien.")
            : !s.f.crankOn ? "Si j'allume sans que la lentille tourne, elle va chauffer. Il faut d'abord lancer le mécanisme." : 'FIN',
          bougie: "Trop petite. Il faut une vraie flamme." } },
        { id: 'mecanisme', n: 'mécanisme', x: 176, y: 116, w: 48, h: 24, at: [204, 154],
          look: (s) => s.f.crankOn ? "Ça tourne ! Tic, tac, tic, tac." : "Des engrenages bien graissés, et un trou carré. Il manque une manivelle.",
          use: (s) => s.f.crankOn ? "Il tourne très bien sans moi." : "Sans manivelle, rien à faire.",
          with: { ombremanivelle: [sfx('key'), "L'ombre de la manivelle, dans l'ombre du trou. Et on tourne…", { wait: 500 }, set('crankOn'), drop('ombremanivelle'), sfx('gears'), B("Elle tourne. Bon sang, Joséphine tourne !"), O("Il ne reste plus qu'à allumer.")] } },
        { id: 'barnabe', n: 'Barnabé', person: true, x: 284, y: 88, w: 40, h: 54, at: [272, 154],
          look: { odile: "Barnabé Le Goff, gardien du phare. Il boude avec beaucoup de métier. Et il n'a pas d'ombre.", ombre: "Il a maigri. Je m'en fiche. Il a maigri, quand même." },
          talk: [{ talk: 'barnabe' }], take: "Il est vissé à son fauteuil.",
          with: { bouteille: 'BOUT', lanterne: B("Éteignez ça, vous allez réveiller mes sentiments."), formulaire: B("Un formulaire ? Dehors.") } },
        { id: 'courrier', n: 'pile de courrier', x: 250, y: 114, w: 26, h: 18, at: [258, 154],
          look: { odile: "Des lettres de l'administration. « Le phare sera bientôt remplacé par une application. » Il y a une trace de tasse sur la signature.", ombre: "Il les lisait à voix haute, le soir. De moins en moins haut." } },
        { id: 'fenetre', n: 'fenêtre ouverte', x: 338, y: 44, w: 42, h: 66, at: [356, 152],
          look: { odile: (s) => s.f.knowCrank && !s.f.crankOn ? "La manivelle est en bas, coincée dans les rochers. Trente mètres de mur tout lisse." : "Trente mètres de vide, et la mer au bout. On entend une corne de brume, très loin.", ombre: "Un grand mur bien vertical. Pour moi, c'est un trottoir." },
          use: { odile: "Descendre par là ? J'ai une mutuelle, pas des ailes.", ombre: 'MUR' }, take: { ombre: 'MUR' } },
      ],
    },
  };

  /* ------------------------------------------------- Scènes partagées */
  // Partout ailleurs, 'CHAT', 'FIN'… en majuscules renvoient à ces scènes.
  const scenes = {
    CHAT: [M("Voyons. Petite ombre de chat, grosse lampe, beaucoup de brouillard…"), { fx: 'tigre' }, sfx('meow'), { wait: 900 }, G("KRRRÂÂÂ !!!"), { fx: 'envol' }, set('keyFell'), drop('ombrechat'), { wait: 500 }, sfx('splash'),
      M("Il a lâché la clé !"), M("Dans l'eau. J'avais dit que je faisais peur, pas que je visais."), T("Un tigre ! J'ai vu un tigre de brouillard ! Il n'y a pas de formulaire pour ça !")],
    FORM: (s) => !(s.f.stamped && s.f.signed) ? [T("Voyons… 27-B, bien."), T(!s.f.stamped && !s.f.signed ? "Ni tampon, ni signature d'un témoin. C'est du papier peint." : !s.f.stamped ? "Il manque le tampon. Sans tampon, c'est de la poésie." : "Il manque la signature d'un témoin. Soizic, par exemple."), set('knowGate')]
      : [T("Tampon… signature… Ce tampon sent la seiche."), O("C'est un tampon côtier."), T("Mademoiselle, c'est le plus beau 27-B que j'aie vu depuis 1998. Passage autorisé."), set('passOK'), drop('formulaire'), sfx('stamp'),
        (s2) => s2.f.gotKey ? T("Vous avez la clé, vous avez le droit. Allez-y.") : [T("Seul petit détail : la clé de la grille. Le goéland me l'a prise."), set('knowKey')]],
    LUN: (s) => s.f.paire === 2 ? [Z("Mes lunettes ! Mes rouges ! Oh, Odile, tu as vieilli."), O("Merci."), Z("Moi aussi, remarque. Et je servais du cidre au porte-manteau ?"), set('glasses'), drop('lunettes'), sfx('ok')]
      : [Z(["On dirait ma directrice d'école. C'est pas à moi, ça.", "Je vois tout vert, et je me sens invitée à un gala. C'est pas les miennes.", '', "Un monocle ? Je tiens un bar, pas une banque."][s.f.paire]), drop('lunettes'), "Je les remets sur l'étagère. Il doit y avoir un indice quelque part, ici."],
    SIGN: (s) => s.f.signed ? Z("J'ai déjà signé, ma grande.") : s.f.glasses ? [Z("Fais voir… « circulation nocturne »… « restitution »… Ça, c'est bien toi. Je signe !"), set('signed'), sfx('ok')]
      : [Z("Un papier à signer ? Je ne signe pas ce que je ne lis pas, et je ne lis rien : j'ai perdu mes lunettes."), set('knowGlasses'), O("Perdues ? Alors elles sont sûrement chez moi. Elles sont comment ?"), Z("Euh… très jolies.")],
    BOUT: [O("Objet numéro 412. « À remettre à celui qui allume. » Je crois que c'est vous."), B("Donnez."), { wait: 600 },
      B("« Cette nuit, la tempête a pris notre mât, notre radio et notre courage. »"), B("« Il restait votre lumière. On l'a suivie. Nous étions onze à bord. Merci. »"), { wait: 700 },
      B("Onze. J'ai cru que personne ne regardait."), O("Et ce soir, il y en a un douzième. Yann tourne dans le brouillard, et il cherche votre lumière."), set('convaincu'), drop('bouteille'), sfx('ok'), 'PRET'],
    PRET: (s) => s.f.reconnu && s.f.convaincu && !s.f.knowCrank ? [B("Bon. On rallume. Où est ma manivelle… Ah."), O("Ah ?"), B("Je l'ai jetée par la fenêtre. Il y a trois nuits. C'était un moment assez théâtral."), set('knowCrank'), M("Je l'ai vue passer. C'est là que je suis partie.")] : null,
    MUR: (s) => s.f.crankOn ? "J'ai déjà fait ma promenade." : has(s, 'ombremanivelle') ? "J'ai déjà l'ombre de la manivelle." : !s.f.knowCrank ? "Trente mètres de mur, je peux. Mais pour aller chercher quoi ?"
      : [{ fx: 'descente' }, "Je coule le long du mur…", { wait: 800 }, "La voilà, coincée dans les rochers. La manivelle est trop lourde. Son ombre, non.", give('ombremanivelle'), sfx('shadow')],
    FIN: [O("Pour allumer, je dois donner la flamme de la lanterne. Votre flamme."), M("Je sais. Sans elle, je m'efface."), O("Seulement une seconde. Après, il y aura la plus grande lumière de la côte."),
      M("Et s'il ne me reprend pas ?"), B("Idiote. J'ai laissé la fenêtre ouverte trois nuits."), { wait: 500 }, M("Alors souffle pas dessus. Allume."),
      drop('lanterne'), sfx('fire'), set('noir'), { wait: 1500 }, set('phareOn'), { unset: 'noir' }, sfx('phare'), { fx: 'flash' }, { wait: 1400 },
      B("Regardez-la. Elle tourne."), M("Regarde-toi. Tu as une ombre immense."), B("Il était temps qu'elle rentre."), M("Je reste pour la vue. Pas pour toi."), B("Évidemment."), { wait: 500 },
      { who: 'odile' }, set('aube'), { go: 'quai', at: [300, 150], all: true, quiet: true }, sfx('horn'), { wait: 900 },
      N("5 h 52. Le brouillard se lève. La Tête de mule rentre au port, avec Yann, onze caisses de bulots et une grosse fatigue."),
      T("Arrivée à 5 h 52. Je note : « Soulagement général. » Il n'y a pas de case, j'en dessine une."),
      O("Objet numéro 413 : une ombre. Rendue à son propriétaire. Dossier classé."),
      { go: 'bureau', at: [300, 152], all: true, quiet: true }, set('epilogue'), { wait: 700 }, O("Une petite sieste, et… Tiens."), O("Un autre carton. « Trouvée au large. Ne pas l'écouter après minuit. »"), { wait: 400 },
      N("Du carton monte, tout doucement, une voix sans personne. Elle chante."), O("Ah non. Pas la valse du bulot."), { end: true }],
  };

  /* -------------------------------------------------------- Dialogues */
  const od = (s) => s.who === 'odile', om = (s) => s.who === 'ombre';
  const talks = {
    ombre0: { bye: M("C'est ça. Va classer quelque chose."), topics: [
      { id: 'qui', t: "Comment vous appelez-vous ?", do: M("Une ombre n'a pas de nom. Elle a celui de l'autre. Et l'autre, je ne lui parle plus.") },
      { id: 'proprio', t: "À qui appartenez-vous ?", do: [M("À un vieux têtu qui sent l'huile de lampe. Je n'en dirai pas plus."), O("De l'huile de lampe. Je note.")] },
      { id: 'lampe', t: "Pourquoi restez-vous collée au mur ?", do: [M("À cause de ta lampe de bureau ! Trop blanche. Je ne peux pas bouger."), M("Il me faudrait une flamme. Une petite, qui se promène. Là, je te suivrais. Peut-être.")] },
      { id: 'carton', t: "Qui vous a mise dans un carton ?", do: M("Un monsieur avec des gants et un carnet. Il a dit « objet non identifié » et il a fait un nœud.") }] },
    theodule: { hello: (s) => s.seen.theodulebye ? null : s.who === 'odile' ? T("Halte ! Ah, c'est vous. Vous n'étiez pas enfermée ?") : [T("Je ne vois rien. Il n'y a pas de case pour ce que je vois."), M("Il est charmant.")],
      bye: T("Circulez. Lentement, c'est mouillé."), topics: [
        { id: 'jetee', if: od, t: "Je dois aller sur la jetée.", do: (s) => s.f.passOK ? T("Vous avez l'autorisation. J'en suis encore ému.") : [T("Interdit ! Le phare est éteint depuis trois nuits. Sans lumière, pas de jetée."), T("Sauf avec un formulaire 27-B, tamponné par votre bureau et signé par un témoin."), set('knowGate')] },
        { id: 'cle', if: od, t: "Où est la clé de la grille ?", do: (s) => s.f.gotKey ? T("C'est vous qui l'avez. J'ai vu le homard. Je ne poserai pas de question.") : s.f.keyFell ? T("Au fond du port, là, devant la bitte. J'ai signalé la noyade.") : [T("C'est… délicat. Le goéland me l'a volée. Il est là-haut, sur le réverbère."), T("Je lui ai dressé trois procès-verbaux. Il les a mangés."), set('knowKey')] },
        { id: 'carton', if: od, t: "C'est vous, le carton ?", do: [T("Oui. J'ai trouvé cette chose qui boudait sur la jetée. J'ai fait un nœud réglementaire."), O("Elle vous en veut."), T("Je n'ai rien entendu.")] },
        { id: 'phare', if: od, t: "Et le gardien du phare ?", do: [T("Barnabé ? Il ne répond plus. Trois nuits sans lumière, et pas une ligne d'explication."), T("Avant, on voyait son ombre passer dans la lanterne, avec sa casquette et sa pipe.")] },
        { id: 'peur', if: om, t: "Bouh.", do: [T("Je n'ai pas entendu « bouh ». C'est le vent. Un vent mal élevé.")] }] },
    soizic: { hello: (s) => s.f.jukeOff || s.seen.soizicbye ? null : Z("HEIN ? QUOI ? PARLE PLUS FORT !"), bye: Z("À tout à l'heure. Attention à la marche, elle est en colère."), topics: [
      { id: 'juke', if: (s) => !s.f.jukeOff, t: "Pourquoi ne pas l'éteindre ?", do: [Z("Le bouton est cassé, et la prise est derrière ! Personne n'a le bras assez plat !"), Z("Celui qui fait taire cette valse, je lui donne ce qu'il veut !")] },
      { id: 'encre', if: (s) => od(s) && s.f.knowInk && !s.f.gotEncre, t: "Auriez-vous de l'encre ?", do: (s) => !s.f.jukeOff ? Z("DE L'ANCRE ? Va voir sur le port ! J'entends rien avec cette valse !") : [Z("De l'encre ? J'ai quarante seiches en cuisine, ma belle. Tiens, un petit pot."), set('gotEncre'), give('encre'), sfx('ok')] },
      { id: 'signer', if: (s) => od(s) && has(s, 'formulaire') && !s.f.signed, t: "Pouvez-vous signer ce formulaire ?", do: 'SIGN' },
      { id: 'lun', if: (s) => od(s) && s.f.knowGlasses && !s.f.glasses, t: "Vos lunettes, elles ressemblent à quoi ?", do: [Z("À des lunettes ! Je les avais le jour du bateau de Yann, tiens. Il y a une photo au mur.")] },
      { id: 'yann', t: "Des nouvelles de Yann ?", do: [Z("Il devait rentrer il y a deux nuits. La radio dit qu'il tourne dans le brouillard."), Z("Sans le phare, il ne trouvera jamais l'entrée du port.")] },
      { id: 'ombre', if: od, t: "Connaissez-vous cette ombre ?", do: (s) => s.f.glasses ? [Z("Oh ! Cette casquette ! Cette pipe ! Mais c'est l'ombre de Barnabé, du phare !"), M("Elle a dit ça sans preuve.")] : [Z("Quelle ombre ? Le grand monsieur, là ? Il ne boit rien ?"), M("Je l'aime bien, elle.")] },
      { id: 'boire', if: om, t: "Je prendrais bien un verre. L'ombre d'un verre.", do: [Z("Et un verre de rien pour le monsieur tout en noir !"), M("Excellente année.")] }] },
    barnabe: { bye: B("C'est ça. Refermez l'escalier."), topics: [
      { id: 'pourquoi', if: od, t: "Pourquoi avoir éteint le phare ?", do: [B("Parce qu'ils ont tous un petit écran qui leur dit où est la terre."), B("J'ai éteint pour voir si quelqu'un s'en rendrait compte. Trois nuits. Personne n'est venu."), O("Je suis venue."), B("Pour rendre un objet.")] },
      { id: 'yann', if: (s) => od(s) && !s.f.convaincu, t: "Yann est perdu en mer !", do: [B("On dit ça. On m'a déjà dit que j'étais indispensable. C'était pour me vendre un calendrier."), B("Montrez-moi une seule personne que cette lumière a aidée. Une seule. Par écrit.")] },
      { id: 'ombre', if: (s) => od(s) && !s.f.reconnu, t: "Cette ombre est à vous.", do: [B("N'importe qui peut porter une casquette. Qu'elle le prouve elle-même."), M("Je n'ai rien à prouver à personne ! … Bon, d'accord, passe-moi la parole.")] },
      { id: 'preuve', if: (s) => om(s) && !s.f.reconnu, t: "C'est moi, vieux têtu.", do: [B("Si tu es mon ombre, tu connais le nom de la grande lentille. Je lui dis bonsoir depuis quarante ans."), { choose: [
        { t: 'Marguerite.', do: B("Marguerite, c'était la chèvre. Raté.") }, { t: 'La grosse loupe.', do: B("Elle t'a entendue. Elle est vexée.") },
        { t: 'Joséphine.', do: [M("Joséphine. Tu lui dis bonsoir avant moi, tous les soirs."), { wait: 400 }, B("C'est donc bien toi."), B("Tu es partie."), M("Tu avais éteint. Une ombre sans lumière, ça devient quoi ?"), B("Je n'avais pas pensé à ça."), set('reconnu'), sfx('ok'), 'PRET'] },
        { t: 'Brigitte.', do: B("Brigitte, c'est ma sœur. Et elle ne tourne pas.") }] }] },
      { id: 'manger', if: (s) => om(s) && s.f.reconnu, t: "Tu as mangé, au moins ?", do: [B("Des sardines."), M("Trois nuits de sardines."), B("C'était pas pareil sans toi au mur.")] },
      { id: 'man', if: (s) => s.f.knowCrank && !s.f.crankOn, t: "Et la manivelle ?", do: B("Par la fenêtre, tout en bas, dans les rochers. Aucun être humain ne peut descendre ce mur.") },
      { id: 'pret', if: (s) => s.f.crankOn, t: "Tout est prêt ?", do: B("L'huile est bonne, Joséphine tourne. Il ne manque que la flamme. Dans le brûleur, sous la lentille.") }] },
  };

  /* ----------------------------------------------- Carnet et indices */
  const goals = [
    { id: 'carton', t: 'Ouvrir le carton qui bouge', when: () => true, done: (s) => s.f.boxOpen, h: ["La ficelle est trop serrée pour les doigts.", "Il y a de quoi couper sur mon bureau, juste à côté.", "Prends le coupe-papier, touche-le dans l'inventaire, puis touche le carton."] },
    { id: 'flamme', t: "Convaincre l'ombre de me suivre", when: (s) => s.f.boxOpen, done: (s) => s.team, h: ["L'ombre veut une petite flamme qui se promène. Parle-lui.", "Sur l'étagère, il y a une lanterne vide et un gâteau avec une bougie.", "Mets la bougie dans la lanterne, allume-la au poêle, puis utilise-la sur l'ombre."] },
    { id: 'porte', t: 'Sortir du bureau', when: (s) => s.team, done: (s) => s.f.doorOpen, h: ["La clé est dehors. Quelqu'un de très plat pourrait aller voir.", "Joue l'Ombre et passe sous la porte. Elle ne porte pas les objets, mais elle peut prendre leur ombre.", "Prends l'ombre de la clé sur le quai, reviens, et utilise-la sur la porte."] },
    { id: 'pass', t: "Obtenir l'accès à la jetée", when: (s) => s.f.doorOpen, done: (s) => s.f.passOK, h: ["Demande à Théodule ce qu'il lui faut.", "Le formulaire 27-B est dans mon classeur. Il faut le tamponner et le faire signer par Soizic.", "Utilise le tampon encré sur le formulaire, fais signer Soizic, puis donne-le à Théodule."] },
    { id: 'encre', t: 'Trouver de l’encre pour mon tampon', when: (s) => s.f.doorOpen && s.f.knowInk, done: (s) => s.f.inked, h: ["Au café, regarde le plat du jour.", "Soizic a de l'encre de seiche, mais elle n'entend rien à cause du juke-box. L'Ombre peut atteindre la prise.", "Avec l'Ombre, prends l'ombre de la prise. Ensuite, Odile demande l'encre à Soizic et l'utilise sur le tampon."] },
    { id: 'lunettes', t: 'Rendre ses lunettes à Soizic', when: (s) => s.f.knowGlasses, done: (s) => s.f.glasses, h: ["Les lunettes perdues finissent toutes sur mon étagère. Mais lesquelles ?", "Soizic les porte sur la photo du café.", "Prends les rondes et rouges sur l'étagère du bureau, et utilise-les sur Soizic."] },
    { id: 'goeland', t: 'Récupérer la clé de la grille', when: (s) => s.f.knowKey || s.f.keyFell, done: (s) => s.f.gotKey, h: ["Le goéland n'a peur de rien, sauf d'un certain animal. Et si la clé tombe à l'eau, pense au métal.", "L'Ombre peut prendre l'ombre du chat, au café, et la montrer devant le réverbère. Pour l'eau : un aimant et une ficelle.", "Ombre du chat sur le réverbère. Puis combine l'aimant homard et la ficelle, et utilise-les sur l'eau du port."] },
    { id: 'grille', t: 'Aller au phare', when: (s) => s.f.passOK && s.f.gotKey, done: (s) => s.f.phareVu, h: ["J'ai la clé et l'autorisation.", "Utilise la clé sur la grille, puis passe la grille."] },
    { id: 'reconnu', t: "Prouver que l'ombre est à Barnabé", when: (s) => s.f.phareVu, done: (s) => s.f.reconnu, h: ["C'est à l'Ombre de lui parler.", "Barnabé demande le nom de la lentille. Odile peut lire la plaque.", "Avec l'Ombre, parle à Barnabé et réponds « Joséphine »."] },
    { id: 'convaincre', t: 'Redonner à Barnabé le goût d’allumer', when: (s) => s.f.phareVu, done: (s) => s.f.convaincu, h: ["Il veut une preuve écrite que sa lumière a servi à quelqu'un.", "Un objet de mon étagère attend depuis trente ans « celui qui allume ».", "Prends la bouteille dans le bureau et utilise-la sur Barnabé."] },
    { id: 'manivelle', t: 'Faire tourner la lentille', when: (s) => s.f.knowCrank, done: (s) => s.f.crankOn, h: ["La manivelle est tout en bas d'un mur vertical.", "Pour l'Ombre, un mur est un trottoir. La fenêtre est ouverte.", "Avec l'Ombre, utilise la fenêtre, puis l'ombre de la manivelle sur le mécanisme."] },
    { id: 'allumer', t: 'Rallumer le phare', when: (s) => s.f.crankOn, done: (s) => s.f.phareOn, h: ["Il faut une flamme.", "Avec Odile, utilise la lanterne sur le brûleur, sous la lentille."] },
  ];

  const intro = [N("Port-Lanvec, un soir de décembre. 23 h 58."), O("Vingt-six ans au Bureau des objets trouvés. J'ai tout vu : des parapluies, un hélicon, une jambe de bois."), sfx('knock'), { wait: 500 },
    O("Mais un carton qui frappe de l'intérieur, ça, c'est nouveau.")];

  root.APP_DATA = { title: 'Le Bureau des ombres trouvées', start: { room: 'bureau', pos: [286, 154] }, items, combine, fallback, rooms, scenes, talks, goals, intro };
})(typeof window !== 'undefined' ? window : globalThis);
