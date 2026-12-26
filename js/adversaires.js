// Cinq caractères : les défauts sont volontaires, on apprend à les repérer.
export const ADVERSAIRES = [
  { nom: 'Nadia', style: 'prudente', conseil: 'joue peu de mains. Si elle relance, elle a presque toujours du jeu.', profil: { large: 0.55, agressif: 0.5, bluff: 0.02, flou: 0.1 } },
  { nom: 'Marco', style: 'agressif', conseil: 'mise souvent, parfois sans rien. Ne te couche pas à chaque fois.', profil: { naif: true, large: 1.4, agressif: 1.5, bluff: 0.32, flou: 0.14 } },
  { nom: 'Lucie', style: 'curieuse', conseil: 'suit presque tout pour voir. Inutile de la bluffer : mise quand tu as du jeu.', profil: { naif: true, large: 2.1, agressif: 0.35, bluff: 0.04, flou: 0.34 } },
  { nom: 'Bernard', style: 'solide', conseil: 'joue correctement, sans grosse erreur.', profil: { large: 1, agressif: 1, bluff: 0.12, flou: 0.06 } },
  { nom: 'Inès', style: 'imprévisible', conseil: 'change souvent de rythme. Fie-toi à tes cartes et au prix.', profil: { naif: true, large: 1.6, agressif: 1, bluff: 0.2, flou: 0.26 } },
];
