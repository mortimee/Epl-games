import { DetailedPosition, Player, Position } from '../types/football';

type Foot = 'Right' | 'Left' | 'Both';
type PlayerTuple = [
  clubId: string,
  name: string,
  shortName: string,
  number: number,
  detailedPos: DetailedPosition,
  nationality: string,
  age: number,
  heightCm: number,
  foot: Foot,
  marketValueM: number,
  overall: number,
  starter: boolean,
  pac: number,
  sho: number,
  pas: number,
  dri: number,
  def: number,
  phy: number,
  gk: number | undefined,
  apps: number,
  goals: number,
  assists: number,
  xG: number,
  xA: number,
  cleanSheets: number,
  saves: number,
  passAcc: number,
  tackles: number,
  yc: number,
  rating: number,
];

function posGroup(pos: DetailedPosition): Position {
  if (pos === 'GK') return 'GK';
  if (pos === 'CB' || pos === 'LB' || pos === 'RB') return 'DEF';
  if (pos === 'CDM' || pos === 'CM' || pos === 'CAM') return 'MID';
  return 'FWD';
}

function slug(clubId: string, num: number, name: string): string {
  return `${clubId}-${num}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function formFromRating(r: number, seed: number): ('W' | 'D' | 'L')[] {
  const out: ('W' | 'D' | 'L')[] = [];
  for (let i = 0; i < 5; i++) {
    const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const f = v - Math.floor(v);
    if (r >= 7.3) out.push(f > 0.25 ? 'W' : f > 0.1 ? 'D' : 'L');
    else if (r >= 6.9) out.push(f > 0.45 ? 'W' : f > 0.2 ? 'D' : 'L');
    else out.push(f > 0.65 ? 'W' : f > 0.35 ? 'D' : 'L');
  }
  return out;
}

const RAW_PLAYERS: PlayerTuple[] = [
  // ───────── ARSENAL ─────────
  ['ars', 'David Raya', 'Raya', 22, 'GK', 'Spain', 29, 183, 'Right', 40, 86, true, 54, 30, 78, 52, 42, 74, 86, 36, 0, 0, 0, 0.2, 16, 86, 81.4, 0.1, 2, 7.25],
  ['ars', 'Ben White', 'White', 4, 'RB', 'England', 27, 186, 'Right', 55, 83, true, 78, 52, 79, 77, 84, 79, undefined, 28, 2, 4, 1.3, 3.4, 12, 0, 86.2, 1.9, 4, 7.18],
  ['ars', 'William Saliba', 'Saliba', 2, 'CB', 'France', 24, 192, 'Right', 80, 88, true, 82, 45, 76, 72, 89, 86, undefined, 35, 2, 1, 1.8, 0.6, 15, 0, 92.8, 2.1, 3, 7.42],
  ['ars', 'Gabriel Magalhaes', 'Gabriel', 6, 'CB', 'Brazil', 27, 190, 'Left', 75, 87, true, 76, 52, 68, 66, 88, 88, undefined, 34, 4, 1, 3.9, 0.4, 15, 0, 89.6, 1.8, 6, 7.39],
  ['ars', 'Jurrien Timber', 'Timber', 12, 'LB', 'Netherlands', 23, 179, 'Right', 48, 82, true, 82, 50, 78, 80, 83, 78, undefined, 30, 1, 3, 1.0, 2.5, 13, 0, 88.9, 2.4, 5, 7.16],
  ['ars', 'Declan Rice', 'Rice', 41, 'CDM', 'England', 26, 188, 'Right', 110, 87, true, 75, 68, 84, 79, 86, 87, undefined, 35, 5, 8, 4.1, 6.2, 14, 0, 90.4, 2.6, 5, 7.46],
  ['ars', 'Martin Odegaard', 'Odegaard', 8, 'CAM', 'Norway', 26, 178, 'Left', 100, 89, true, 76, 80, 90, 89, 62, 67, undefined, 31, 7, 10, 6.4, 9.6, 11, 0, 88.1, 1.3, 2, 7.58],
  ['ars', 'Mikel Merino', 'Merino', 23, 'CM', 'Spain', 28, 189, 'Left', 45, 83, true, 67, 74, 81, 78, 79, 84, undefined, 29, 6, 3, 5.2, 2.8, 10, 0, 84.7, 2.2, 4, 7.14],
  ['ars', 'Bukayo Saka', 'Saka', 7, 'RW', 'England', 23, 178, 'Left', 150, 88, true, 86, 84, 84, 89, 64, 72, undefined, 31, 12, 13, 10.2, 10.8, 11, 0, 84.6, 1.4, 4, 7.64],
  ['ars', 'Gabriel Martinelli', 'Martinelli', 11, 'LW', 'Brazil', 23, 178, 'Right', 60, 83, true, 90, 77, 76, 85, 50, 70, undefined, 33, 8, 5, 7.4, 4.9, 10, 0, 80.5, 1.2, 2, 7.12],
  ['ars', 'Kai Havertz', 'Havertz', 29, 'ST', 'Germany', 25, 193, 'Left', 75, 84, true, 79, 81, 79, 82, 58, 78, undefined, 29, 12, 4, 11.4, 3.8, 10, 0, 81.9, 0.9, 4, 7.22],
  ['ars', 'Leandro Trossard', 'Trossard', 19, 'LW', 'Belgium', 30, 172, 'Both', 35, 82, false, 78, 80, 79, 84, 48, 63, undefined, 35, 8, 6, 6.8, 5.1, 8, 0, 82.4, 0.8, 3, 7.06],
  ['ars', 'Gabriel Jesus', 'Jesus', 9, 'ST', 'Brazil', 27, 175, 'Right', 45, 81, false, 81, 77, 77, 85, 49, 72, undefined, 22, 6, 3, 6.1, 2.4, 5, 0, 80.1, 1.1, 3, 6.95],
  ['ars', 'Thomas Partey', 'Partey', 5, 'CDM', 'Ghana', 31, 185, 'Right', 18, 82, false, 68, 70, 82, 78, 81, 82, undefined, 32, 3, 2, 2.4, 2.0, 11, 0, 87.9, 2.3, 6, 7.11],

  // ───────── MANCHESTER CITY ─────────
  ['mci', 'Ederson', 'Ederson', 31, 'GK', 'Brazil', 31, 188, 'Left', 32, 87, true, 63, 40, 91, 60, 44, 78, 86, 31, 0, 2, 0, 0.9, 12, 68, 86.4, 0.1, 3, 7.19],
  ['mci', 'Kyle Walker', 'Walker', 2, 'RB', 'England', 34, 183, 'Right', 12, 81, true, 87, 56, 74, 75, 79, 81, undefined, 24, 0, 1, 0.4, 1.3, 8, 0, 89.2, 1.5, 3, 6.89],
  ['mci', 'Ruben Dias', 'Dias', 3, 'CB', 'Portugal', 27, 187, 'Right', 75, 87, true, 69, 44, 75, 68, 88, 86, undefined, 30, 1, 0, 1.2, 0.4, 11, 0, 93.4, 1.6, 4, 7.28],
  ['mci', 'Manuel Akanji', 'Akanji', 25, 'CB', 'Switzerland', 29, 188, 'Right', 38, 83, true, 78, 48, 78, 73, 83, 81, undefined, 30, 1, 2, 1.1, 1.0, 10, 0, 92.1, 1.4, 3, 7.12],
  ['mci', 'Josko Gvardiol', 'Gvardiol', 24, 'LB', 'Croatia', 23, 185, 'Left', 75, 85, true, 81, 68, 79, 78, 84, 83, undefined, 35, 5, 2, 3.8, 2.2, 12, 0, 90.3, 1.8, 3, 7.36],
  ['mci', 'Rodri', 'Rodri', 16, 'CDM', 'Spain', 28, 191, 'Right', 130, 91, true, 67, 79, 89, 82, 88, 87, undefined, 32, 6, 7, 4.9, 5.1, 13, 0, 93.2, 2.5, 4, 7.82],
  ['mci', 'Mateo Kovacic', 'Kovacic', 8, 'CM', 'Croatia', 30, 177, 'Right', 30, 82, true, 72, 68, 82, 84, 72, 72, undefined, 32, 4, 2, 2.8, 2.4, 9, 0, 91.8, 1.9, 5, 7.08],
  ['mci', 'Kevin De Bruyne', 'De Bruyne', 17, 'CAM', 'Belgium', 33, 181, 'Right', 45, 89, true, 72, 86, 94, 86, 63, 74, undefined, 26, 6, 11, 4.8, 9.9, 7, 0, 83.2, 1.0, 2, 7.64],
  ['mci', 'Phil Foden', 'Foden', 47, 'RW', 'England', 24, 171, 'Left', 140, 88, true, 84, 86, 86, 90, 56, 62, undefined, 31, 11, 6, 8.9, 6.4, 9, 0, 88.6, 1.0, 2, 7.41],
  ['mci', 'Bernardo Silva', 'Bernardo', 20, 'LW', 'Portugal', 30, 173, 'Left', 60, 87, true, 78, 76, 87, 92, 71, 68, undefined, 33, 5, 7, 4.7, 6.9, 10, 0, 90.4, 1.7, 5, 7.33],
  ['mci', 'Erling Haaland', 'Haaland', 9, 'ST', 'Norway', 24, 195, 'Left', 200, 91, true, 89, 94, 70, 81, 46, 89, undefined, 34, 27, 4, 25.4, 3.1, 11, 0, 74.8, 0.4, 3, 7.72],
  ['mci', 'Jeremy Doku', 'Doku', 11, 'LW', 'Belgium', 22, 173, 'Right', 65, 81, false, 93, 69, 75, 90, 38, 69, undefined, 29, 4, 7, 3.6, 5.8, 7, 0, 81.2, 0.9, 2, 7.09],
  ['mci', 'Savinho', 'Savinho', 26, 'RW', 'Brazil', 20, 176, 'Left', 55, 80, false, 88, 68, 77, 86, 40, 62, undefined, 28, 3, 8, 3.9, 6.7, 6, 0, 84.1, 0.8, 1, 7.11],
  ['mci', 'Ilkay Gundogan', 'Gundogan', 19, 'CM', 'Germany', 34, 180, 'Right', 15, 83, false, 64, 78, 86, 83, 70, 70, undefined, 30, 3, 5, 3.5, 4.1, 8, 0, 90.9, 1.3, 2, 7.07],

  // ───────── LIVERPOOL ─────────
  ['liv', 'Alisson Becker', 'Alisson', 1, 'GK', 'Brazil', 32, 193, 'Right', 28, 89, true, 56, 30, 83, 54, 48, 82, 89, 29, 0, 0, 0, 0.3, 13, 82, 84.7, 0.1, 1, 7.41],
  ['liv', 'Trent Alexander-Arnold', 'Alexander-Arnold', 66, 'RB', 'England', 26, 175, 'Right', 75, 86, true, 77, 72, 92, 81, 74, 72, undefined, 32, 3, 10, 2.2, 9.4, 12, 0, 80.6, 1.7, 4, 7.44],
  ['liv', 'Ibrahima Konate', 'Konate', 5, 'CB', 'France', 25, 194, 'Right', 55, 84, true, 81, 40, 70, 68, 85, 87, undefined, 30, 2, 1, 1.6, 0.4, 12, 0, 89.7, 2.0, 5, 7.31],
  ['liv', 'Virgil van Dijk', 'Van Dijk', 4, 'CB', 'Netherlands', 33, 195, 'Right', 30, 89, true, 76, 58, 76, 72, 90, 87, undefined, 36, 3, 1, 2.4, 0.7, 15, 0, 91.6, 1.5, 3, 7.56],
  ['liv', 'Andrew Robertson', 'Robertson', 26, 'LB', 'Scotland', 30, 178, 'Left', 28, 83, true, 80, 60, 82, 79, 80, 77, undefined, 32, 1, 5, 0.9, 5.2, 12, 0, 83.4, 1.8, 4, 7.12],
  ['liv', 'Ryan Gravenberch', 'Gravenberch', 38, 'CDM', 'Netherlands', 22, 190, 'Right', 55, 84, true, 79, 71, 83, 85, 79, 81, undefined, 35, 2, 4, 2.0, 3.2, 14, 0, 89.8, 2.5, 5, 7.45],
  ['liv', 'Alexis Mac Allister', 'Mac Allister', 10, 'CM', 'Argentina', 26, 176, 'Right', 80, 86, true, 71, 79, 87, 85, 77, 75, undefined, 34, 5, 6, 4.1, 5.4, 13, 0, 88.2, 2.7, 6, 7.48],
  ['liv', 'Dominik Szoboszlai', 'Szoboszlai', 8, 'CAM', 'Hungary', 24, 186, 'Right', 75, 84, true, 83, 81, 84, 83, 66, 78, undefined, 33, 6, 6, 5.2, 5.7, 11, 0, 84.3, 1.6, 3, 7.26],
  ['liv', 'Mohamed Salah', 'Salah', 11, 'RW', 'Egypt', 32, 175, 'Left', 55, 90, true, 89, 89, 84, 90, 48, 76, undefined, 36, 25, 16, 22.8, 12.6, 14, 0, 79.4, 0.7, 1, 7.91],
  ['liv', 'Luis Diaz', 'Diaz', 7, 'LW', 'Colombia', 28, 180, 'Right', 80, 85, true, 91, 80, 77, 88, 52, 74, undefined, 33, 11, 5, 9.6, 4.2, 11, 0, 82.9, 1.3, 4, 7.34],
  ['liv', 'Cody Gakpo', 'Gakpo', 18, 'ST', 'Netherlands', 25, 193, 'Right', 60, 83, true, 84, 82, 78, 83, 50, 80, undefined, 32, 10, 4, 9.2, 3.8, 10, 0, 81.2, 0.9, 2, 7.21],
  ['liv', 'Diogo Jota', 'Jota', 20, 'ST', 'Portugal', 28, 178, 'Both', 50, 84, false, 84, 84, 76, 85, 56, 76, undefined, 25, 9, 3, 7.9, 2.7, 8, 0, 79.6, 1.1, 2, 7.19],
  ['liv', 'Darwin Nunez', 'Nunez', 9, 'ST', 'Uruguay', 25, 187, 'Right', 55, 81, false, 89, 80, 71, 79, 44, 84, undefined, 29, 7, 3, 8.9, 2.9, 7, 0, 73.1, 0.8, 6, 6.92],
  ['liv', 'Curtis Jones', 'Jones', 17, 'CM', 'England', 24, 185, 'Right', 45, 80, false, 75, 72, 81, 82, 73, 74, undefined, 30, 3, 4, 2.6, 3.1, 9, 0, 91.2, 1.8, 3, 7.05],

  // ───────── CHELSEA ─────────
  ['che', 'Robert Sanchez', 'Sanchez', 1, 'GK', 'Spain', 27, 197, 'Right', 22, 80, true, 54, 28, 72, 48, 39, 76, 80, 30, 0, 0, 0, 0.1, 9, 88, 78.2, 0.1, 4, 6.84],
  ['che', 'Malo Gusto', 'Gusto', 27, 'RB', 'France', 21, 179, 'Right', 38, 80, true, 86, 54, 77, 79, 76, 73, undefined, 29, 0, 4, 0.5, 3.8, 8, 0, 86.7, 2.2, 5, 6.98],
  ['che', 'Wesley Fofana', 'Fofana', 29, 'CB', 'France', 24, 186, 'Right', 40, 81, true, 80, 42, 71, 69, 82, 80, undefined, 21, 0, 0, 0.6, 0.3, 6, 0, 89.3, 1.9, 5, 6.96],
  ['che', 'Levi Colwill', 'Colwill', 6, 'CB', 'England', 22, 187, 'Left', 55, 81, true, 75, 45, 79, 72, 81, 81, undefined, 32, 1, 1, 1.1, 0.9, 10, 0, 90.4, 1.7, 6, 7.04],
  ['che', 'Marc Cucurella', 'Cucurella', 3, 'LB', 'Spain', 26, 173, 'Left', 32, 81, true, 79, 58, 78, 79, 80, 77, undefined, 32, 3, 2, 2.1, 2.4, 10, 0, 87.2, 2.8, 7, 7.18],
  ['che', 'Moises Caicedo', 'Caicedo', 25, 'CDM', 'Ecuador', 23, 178, 'Right', 80, 84, true, 77, 64, 81, 79, 84, 82, undefined, 35, 2, 3, 1.6, 2.6, 11, 0, 89.6, 3.1, 8, 7.36],
  ['che', 'Enzo Fernandez', 'Enzo', 8, 'CM', 'Argentina', 24, 178, 'Right', 75, 83, true, 68, 74, 87, 81, 73, 73, undefined, 33, 5, 7, 4.4, 6.2, 9, 0, 85.9, 2.2, 5, 7.22],
  ['che', 'Cole Palmer', 'Palmer', 20, 'CAM', 'England', 22, 185, 'Left', 130, 87, true, 79, 86, 87, 87, 50, 68, undefined, 34, 17, 10, 14.9, 9.8, 10, 0, 84.3, 0.9, 4, 7.68],
  ['che', 'Noni Madueke', 'Madueke', 11, 'RW', 'England', 22, 182, 'Left', 40, 80, true, 88, 76, 73, 84, 42, 68, undefined, 29, 8, 3, 7.6, 2.9, 7, 0, 80.5, 0.9, 3, 7.06],
  ['che', 'Pedro Neto', 'Neto', 7, 'LW', 'Portugal', 24, 172, 'Left', 55, 82, true, 91, 74, 80, 86, 46, 65, undefined, 30, 4, 6, 3.8, 5.4, 8, 0, 81.9, 1.0, 4, 7.09],
  ['che', 'Nicolas Jackson', 'Jackson', 15, 'ST', 'Senegal', 23, 187, 'Right', 55, 81, true, 85, 79, 71, 80, 42, 79, undefined, 30, 11, 5, 11.8, 3.9, 7, 0, 77.6, 0.6, 7, 7.12],
  ['che', 'Christopher Nkunku', 'Nkunku', 18, 'CAM', 'France', 27, 175, 'Right', 50, 82, false, 81, 81, 80, 84, 46, 68, undefined, 24, 6, 2, 5.4, 2.1, 5, 0, 82.8, 0.7, 2, 6.96],
  ['che', 'Reece James', 'James', 24, 'RB', 'England', 25, 179, 'Right', 35, 83, false, 80, 71, 83, 80, 81, 82, undefined, 16, 1, 2, 0.7, 1.9, 5, 0, 88.2, 1.9, 3, 7.04],
  ['che', 'Jadon Sancho', 'Sancho', 19, 'LW', 'England', 24, 180, 'Right', 32, 80, false, 80, 72, 80, 85, 42, 63, undefined, 26, 3, 6, 2.8, 4.9, 6, 0, 84.1, 0.8, 2, 6.95],

  // ───────── TOTTENHAM HOTSPUR ─────────
  ['tot', 'Guglielmo Vicario', 'Vicario', 1, 'GK', 'Italy', 28, 194, 'Right', 35, 84, true, 55, 25, 72, 48, 40, 76, 84, 28, 0, 0, 0, 0.1, 8, 92, 82.5, 0.1, 2, 7.16],
  ['tot', 'Pedro Porro', 'Porro', 23, 'RB', 'Spain', 25, 173, 'Right', 48, 82, true, 83, 72, 83, 81, 74, 72, undefined, 33, 3, 7, 2.8, 6.2, 8, 0, 82.4, 2.2, 5, 7.18],
  ['tot', 'Cristian Romero', 'Romero', 17, 'CB', 'Argentina', 26, 185, 'Right', 65, 85, true, 76, 52, 74, 71, 86, 85, undefined, 26, 2, 0, 1.4, 0.3, 7, 0, 90.2, 2.4, 7, 7.21],
  ['tot', 'Micky van de Ven', 'Van de Ven', 37, 'CB', 'Netherlands', 23, 193, 'Left', 55, 83, true, 92, 48, 72, 72, 83, 80, undefined, 24, 1, 2, 0.9, 1.1, 6, 0, 91.4, 1.7, 3, 7.19],
  ['tot', 'Destiny Udogie', 'Udogie', 13, 'LB', 'Italy', 22, 187, 'Left', 48, 81, true, 85, 62, 76, 80, 79, 80, undefined, 28, 1, 2, 1.2, 2.2, 7, 0, 86.2, 2.5, 5, 6.99],
  ['tot', 'Yves Bissouma', 'Bissouma', 8, 'CDM', 'Mali', 28, 182, 'Right', 30, 80, true, 76, 62, 79, 80, 78, 79, undefined, 29, 2, 0, 1.1, 0.8, 7, 0, 89.1, 2.6, 8, 6.89],
  ['tot', 'Pape Matar Sarr', 'Sarr', 29, 'CM', 'Senegal', 22, 185, 'Right', 45, 80, true, 81, 68, 79, 79, 76, 77, undefined, 32, 3, 3, 2.5, 2.6, 8, 0, 86.8, 2.1, 5, 6.97],
  ['tot', 'James Maddison', 'Maddison', 10, 'CAM', 'England', 28, 175, 'Right', 60, 84, true, 75, 81, 86, 86, 54, 65, undefined, 30, 9, 8, 7.4, 7.9, 7, 0, 84.1, 1.3, 6, 7.36],
  ['tot', 'Dejan Kulusevski', 'Kulusevski', 21, 'RW', 'Sweden', 24, 186, 'Left', 60, 84, true, 79, 79, 84, 85, 64, 81, undefined, 34, 8, 8, 7.1, 7.4, 8, 0, 82.6, 1.8, 4, 7.38],
  ['tot', 'Son Heung-min', 'Son', 7, 'LW', 'South Korea', 32, 184, 'Both', 40, 86, true, 86, 88, 81, 84, 44, 68, undefined, 32, 12, 9, 10.6, 7.8, 7, 0, 81.4, 0.7, 2, 7.39],
  ['tot', 'Dominic Solanke', 'Solanke', 19, 'ST', 'England', 27, 187, 'Right', 45, 82, true, 79, 82, 72, 78, 48, 82, undefined, 29, 11, 4, 10.8, 3.0, 6, 0, 76.9, 0.9, 3, 7.14],
  ['tot', 'Brennan Johnson', 'Johnson', 22, 'RW', 'Wales', 23, 186, 'Right', 50, 80, false, 90, 78, 74, 80, 44, 68, undefined, 31, 9, 3, 8.2, 2.7, 6, 0, 78.8, 0.8, 3, 7.06],
  ['tot', 'Rodrigo Bentancur', 'Bentancur', 30, 'CM', 'Uruguay', 27, 187, 'Right', 35, 81, false, 72, 68, 81, 80, 78, 78, undefined, 26, 2, 2, 1.8, 1.9, 6, 0, 87.3, 2.3, 6, 7.02],
  ['tot', 'Richarlison', 'Richarlison', 9, 'ST', 'Brazil', 27, 184, 'Right', 32, 79, false, 79, 78, 70, 78, 52, 78, undefined, 19, 5, 2, 4.9, 1.7, 4, 0, 74.2, 0.9, 4, 6.84],

  // ───────── NEWCASTLE UNITED ─────────
  ['new', 'Nick Pope', 'Pope', 22, 'GK', 'England', 32, 191, 'Right', 18, 82, true, 50, 22, 64, 42, 38, 80, 83, 28, 0, 0, 0, 0.0, 10, 84, 71.2, 0.1, 2, 7.11],
  ['new', 'Kieran Trippier', 'Trippier', 2, 'RB', 'England', 34, 173, 'Right', 10, 81, true, 70, 66, 86, 77, 79, 72, undefined, 26, 0, 5, 0.4, 4.8, 9, 0, 82.9, 2.1, 4, 7.08],
  ['new', 'Fabian Schar', 'Schar', 5, 'CB', 'Switzerland', 33, 188, 'Right', 10, 81, true, 66, 62, 76, 68, 82, 81, undefined, 32, 3, 1, 2.2, 0.8, 11, 0, 86.1, 1.5, 6, 7.15],
  ['new', 'Dan Burn', 'Burn', 33, 'CB', 'England', 32, 198, 'Left', 9, 79, true, 62, 42, 68, 59, 81, 86, undefined, 34, 1, 1, 1.3, 0.6, 12, 0, 85.4, 1.8, 7, 7.04],
  ['new', 'Lewis Hall', 'Hall', 20, 'LB', 'England', 20, 179, 'Left', 48, 80, true, 80, 66, 81, 79, 77, 73, undefined, 29, 1, 4, 0.9, 3.6, 10, 0, 85.8, 2.3, 4, 7.19],
  ['new', 'Bruno Guimaraes', 'Bruno G.', 39, 'CM', 'Brazil', 27, 182, 'Right', 85, 86, true, 72, 75, 86, 85, 80, 81, undefined, 36, 4, 7, 3.5, 6.1, 12, 0, 87.9, 2.7, 8, 7.51],
  ['new', 'Sandro Tonali', 'Tonali', 8, 'CDM', 'Italy', 24, 181, 'Right', 55, 83, true, 77, 74, 83, 80, 80, 81, undefined, 30, 3, 3, 2.4, 2.8, 11, 0, 86.4, 2.4, 5, 7.26],
  ['new', 'Joelinton', 'Joelinton', 7, 'CM', 'Brazil', 28, 186, 'Right', 40, 82, true, 76, 72, 76, 80, 79, 88, undefined, 31, 4, 3, 3.6, 2.4, 10, 0, 81.7, 2.6, 9, 7.19],
  ['new', 'Jacob Murphy', 'Murphy', 23, 'RW', 'England', 29, 179, 'Right', 18, 78, true, 84, 74, 77, 77, 60, 71, undefined, 32, 6, 8, 4.9, 6.2, 9, 0, 77.6, 1.4, 2, 7.12],
  ['new', 'Anthony Gordon', 'Gordon', 10, 'LW', 'England', 24, 183, 'Right', 70, 83, true, 90, 79, 78, 84, 54, 71, undefined, 32, 8, 6, 7.5, 5.4, 9, 0, 79.8, 1.3, 5, 7.28],
  ['new', 'Alexander Isak', 'Isak', 14, 'ST', 'Sweden', 25, 192, 'Right', 110, 87, true, 87, 88, 76, 86, 40, 77, undefined, 33, 20, 5, 17.8, 4.3, 10, 0, 77.2, 0.5, 2, 7.62],
  ['new', 'Harvey Barnes', 'Barnes', 11, 'LW', 'England', 27, 174, 'Right', 35, 80, false, 84, 79, 74, 82, 46, 69, undefined, 29, 7, 3, 5.8, 2.4, 7, 0, 79.4, 0.9, 2, 7.05],
  ['new', 'Sven Botman', 'Botman', 4, 'CB', 'Netherlands', 25, 195, 'Left', 42, 82, false, 68, 42, 74, 64, 84, 85, undefined, 16, 0, 1, 0.6, 0.4, 6, 0, 89.2, 1.6, 2, 7.08],
  ['new', 'Tino Livramento', 'Livramento', 21, 'RB', 'England', 22, 182, 'Right', 40, 80, false, 84, 58, 76, 79, 78, 75, undefined, 30, 0, 2, 0.4, 1.9, 10, 0, 86.5, 2.2, 3, 7.04],

  // ───────── MANCHESTER UNITED ─────────
  ['mun', 'Andre Onana', 'Onana', 24, 'GK', 'Cameroon', 28, 190, 'Right', 32, 82, true, 54, 28, 82, 52, 42, 76, 82, 35, 0, 0, 0, 0.1, 10, 96, 79.4, 0.1, 2, 6.96],
  ['mun', 'Matthijs de Ligt', 'De Ligt', 4, 'CB', 'Netherlands', 25, 189, 'Right', 45, 83, true, 68, 56, 72, 66, 84, 86, undefined, 31, 2, 0, 1.7, 0.3, 9, 0, 89.4, 1.8, 5, 7.08],
  ['mun', 'Lisandro Martinez', 'Martinez', 6, 'CB', 'Argentina', 27, 175, 'Left', 50, 83, true, 73, 54, 80, 74, 84, 80, undefined, 25, 2, 1, 1.3, 0.8, 7, 0, 90.1, 2.3, 7, 7.12],
  ['mun', 'Noussair Mazraoui', 'Mazraoui', 3, 'CB', 'Morocco', 27, 183, 'Right', 35, 81, true, 79, 60, 79, 80, 80, 75, undefined, 33, 0, 3, 0.7, 2.5, 9, 0, 88.2, 2.4, 4, 7.11],
  ['mun', 'Diogo Dalot', 'Dalot', 20, 'RB', 'Portugal', 25, 183, 'Right', 40, 81, true, 82, 66, 78, 79, 79, 77, undefined, 34, 2, 4, 1.9, 3.1, 9, 0, 84.3, 2.2, 6, 7.02],
  ['mun', 'Manuel Ugarte', 'Ugarte', 25, 'CDM', 'Uruguay', 23, 182, 'Right', 50, 81, true, 74, 58, 77, 76, 83, 82, undefined, 27, 1, 1, 0.8, 1.0, 8, 0, 88.5, 3.3, 9, 7.09],
  ['mun', 'Kobbie Mainoo', 'Mainoo', 37, 'CM', 'England', 19, 175, 'Right', 55, 80, true, 74, 68, 80, 84, 74, 72, undefined, 27, 2, 2, 1.7, 1.8, 7, 0, 88.9, 2.1, 4, 7.04],
  ['mun', 'Amad Diallo', 'Amad', 16, 'RW', 'Ivory Coast', 22, 173, 'Left', 42, 81, true, 86, 77, 79, 85, 52, 64, undefined, 29, 7, 7, 5.8, 5.4, 7, 0, 84.2, 1.4, 3, 7.26],
  ['mun', 'Bruno Fernandes', 'Fernandes', 8, 'CAM', 'Portugal', 30, 179, 'Right', 65, 88, true, 74, 84, 90, 84, 66, 75, undefined, 35, 11, 12, 10.1, 10.8, 9, 0, 79.8, 1.9, 6, 7.52],
  ['mun', 'Alejandro Garnacho', 'Garnacho', 17, 'LW', 'Argentina', 20, 180, 'Right', 50, 80, true, 89, 77, 73, 84, 42, 66, undefined, 34, 7, 4, 7.2, 3.8, 8, 0, 78.6, 0.8, 4, 6.96],
  ['mun', 'Rasmus Hojlund', 'Hojlund', 9, 'ST', 'Denmark', 22, 191, 'Left', 55, 79, true, 85, 78, 66, 76, 38, 80, undefined, 28, 7, 2, 6.9, 1.4, 6, 0, 74.1, 0.5, 3, 6.84],
  ['mun', 'Casemiro', 'Casemiro', 18, 'CDM', 'Brazil', 32, 185, 'Right', 15, 80, false, 58, 72, 77, 72, 82, 84, undefined, 26, 2, 2, 2.0, 1.6, 7, 0, 84.7, 2.9, 7, 6.88],
  ['mun', 'Joshua Zirkzee', 'Zirkzee', 11, 'ST', 'Netherlands', 23, 193, 'Right', 40, 78, false, 73, 76, 76, 80, 44, 76, undefined, 30, 5, 3, 5.1, 2.2, 6, 0, 79.4, 0.7, 2, 6.81],
  ['mun', 'Leny Yoro', 'Yoro', 15, 'CB', 'France', 19, 190, 'Right', 55, 79, false, 79, 40, 72, 69, 80, 76, undefined, 19, 0, 0, 0.5, 0.2, 6, 0, 91.2, 1.6, 2, 6.98],

  // ───────── ASTON VILLA ─────────
  ['avl', 'Emiliano Martinez', 'Martinez', 23, 'GK', 'Argentina', 32, 195, 'Right', 28, 87, true, 54, 28, 76, 52, 42, 80, 87, 35, 0, 0, 0, 0.1, 10, 98, 79.8, 0.1, 4, 7.26],
  ['avl', 'Matty Cash', 'Cash', 2, 'RB', 'Poland', 27, 185, 'Right', 25, 79, true, 81, 66, 75, 75, 77, 76, undefined, 29, 2, 3, 1.5, 2.4, 7, 0, 82.4, 2.0, 6, 6.94],
  ['avl', 'Ezri Konsa', 'Konsa', 4, 'CB', 'England', 27, 183, 'Right', 42, 83, true, 78, 44, 75, 71, 84, 80, undefined, 34, 2, 0, 1.4, 0.4, 9, 0, 92.3, 1.6, 4, 7.22],
  ['avl', 'Pau Torres', 'Torres', 14, 'CB', 'Spain', 28, 191, 'Left', 45, 83, true, 71, 48, 82, 72, 83, 79, undefined, 30, 1, 2, 0.9, 1.3, 9, 0, 90.8, 1.3, 2, 7.16],
  ['avl', 'Lucas Digne', 'Digne', 12, 'LB', 'France', 31, 178, 'Left', 12, 80, true, 76, 68, 82, 77, 77, 73, undefined, 33, 0, 6, 0.6, 5.2, 8, 0, 82.1, 1.9, 5, 7.05],
  ['avl', 'Boubacar Kamara', 'Kamara', 44, 'CDM', 'France', 25, 184, 'Right', 40, 82, true, 73, 58, 80, 77, 83, 81, undefined, 25, 0, 1, 0.5, 1.2, 7, 0, 89.7, 2.6, 5, 7.18],
  ['avl', 'Youri Tielemans', 'Tielemans', 8, 'CM', 'Belgium', 27, 176, 'Right', 38, 83, true, 66, 77, 86, 81, 74, 74, undefined, 35, 3, 7, 2.8, 6.4, 9, 0, 87.2, 1.8, 5, 7.29],
  ['avl', 'John McGinn', 'McGinn', 7, 'CM', 'Scotland', 30, 178, 'Left', 28, 81, true, 73, 74, 80, 80, 74, 84, undefined, 33, 3, 5, 3.1, 4.2, 8, 0, 84.3, 2.1, 6, 7.11],
  ['avl', 'Morgan Rogers', 'Rogers', 27, 'CAM', 'England', 22, 187, 'Right', 50, 81, true, 84, 77, 78, 84, 56, 82, undefined, 34, 8, 8, 7.1, 6.9, 9, 0, 82.6, 1.2, 6, 7.24],
  ['avl', 'Leon Bailey', 'Bailey', 31, 'RW', 'Jamaica', 27, 178, 'Left', 38, 81, true, 88, 78, 77, 83, 42, 68, undefined, 28, 4, 5, 4.2, 4.5, 6, 0, 78.4, 0.8, 3, 6.95],
  ['avl', 'Ollie Watkins', 'Watkins', 11, 'ST', 'England', 29, 180, 'Right', 55, 85, true, 86, 85, 75, 81, 46, 80, undefined, 36, 16, 8, 15.2, 5.9, 9, 0, 76.8, 0.7, 3, 7.42],
  ['avl', 'Jacob Ramsey', 'Ramsey', 41, 'LW', 'England', 23, 180, 'Right', 35, 79, false, 81, 74, 76, 80, 62, 74, undefined, 26, 3, 3, 2.7, 2.6, 6, 0, 84.2, 1.5, 3, 6.92],
  ['avl', 'Amadou Onana', 'Onana', 24, 'CDM', 'Belgium', 23, 195, 'Right', 55, 81, false, 73, 66, 75, 73, 81, 88, undefined, 25, 3, 1, 2.3, 0.8, 7, 0, 86.1, 2.3, 5, 7.02],
  ['avl', 'Tyrone Mings', 'Mings', 5, 'CB', 'England', 31, 196, 'Left', 12, 79, false, 68, 40, 68, 62, 81, 85, undefined, 16, 0, 0, 0.6, 0.2, 5, 0, 87.9, 1.5, 3, 6.93],

  // ───────── BRIGHTON & HOVE ALBION ─────────
  ['bha', 'Bart Verbruggen', 'Verbruggen', 1, 'GK', 'Netherlands', 22, 194, 'Right', 28, 79, true, 52, 24, 76, 48, 36, 74, 80, 32, 0, 0, 0, 0.1, 8, 94, 82.8, 0.1, 1, 6.98],
  ['bha', 'Joel Veltman', 'Veltman', 34, 'RB', 'Netherlands', 33, 184, 'Right', 10, 77, true, 70, 50, 75, 72, 78, 76, undefined, 26, 0, 1, 0.5, 1.2, 6, 0, 86.4, 2.4, 5, 6.92],
  ['bha', 'Lewis Dunk', 'Dunk', 5, 'CB', 'England', 33, 192, 'Right', 12, 80, true, 63, 56, 79, 66, 81, 84, undefined, 29, 1, 1, 1.2, 0.5, 7, 0, 91.2, 1.5, 5, 7.03],
  ['bha', 'Jan Paul van Hecke', 'Van Hecke', 29, 'CB', 'Netherlands', 24, 189, 'Right', 32, 79, true, 70, 44, 76, 67, 80, 82, undefined, 33, 1, 1, 1.0, 0.6, 8, 0, 90.4, 1.9, 7, 7.09],
  ['bha', 'Pervis Estupinan', 'Estupinan', 30, 'LB', 'Ecuador', 27, 175, 'Left', 30, 79, true, 83, 62, 77, 78, 76, 76, undefined, 29, 1, 3, 1.1, 3.1, 7, 0, 84.3, 2.0, 5, 6.98],
  ['bha', 'Carlos Baleba', 'Baleba', 20, 'CDM', 'Cameroon', 21, 179, 'Left', 42, 80, true, 81, 66, 76, 80, 80, 83, undefined, 32, 3, 2, 2.1, 1.6, 8, 0, 87.2, 2.7, 7, 7.21],
  ['bha', 'Yasin Ayari', 'Ayari', 26, 'CM', 'Sweden', 21, 172, 'Right', 16, 76, true, 74, 65, 77, 78, 69, 67, undefined, 28, 2, 2, 1.8, 2.0, 6, 0, 86.1, 1.7, 3, 6.89],
  ['bha', 'Georginio Rutter', 'Rutter', 14, 'CAM', 'France', 22, 182, 'Both', 38, 79, true, 81, 76, 76, 83, 46, 74, undefined, 30, 6, 6, 5.4, 5.1, 6, 0, 78.4, 1.0, 3, 7.08],
  ['bha', 'Yankuba Minteh', 'Minteh', 17, 'RW', 'Gambia', 20, 180, 'Left', 32, 78, true, 92, 72, 72, 82, 50, 70, undefined, 29, 6, 4, 5.1, 3.7, 6, 0, 77.9, 1.3, 3, 7.02],
  ['bha', 'Kaoru Mitoma', 'Mitoma', 22, 'LW', 'Japan', 27, 178, 'Right', 45, 83, true, 88, 76, 78, 88, 52, 65, undefined, 33, 9, 5, 8.1, 4.9, 7, 0, 81.8, 1.2, 2, 7.29],
  ['bha', 'Danny Welbeck', 'Welbeck', 18, 'ST', 'England', 34, 185, 'Right', 10, 79, true, 76, 79, 74, 77, 46, 77, undefined, 29, 9, 4, 8.4, 3.1, 6, 0, 78.6, 0.9, 3, 7.12],
  ['bha', 'Joao Pedro', 'Joao Pedro', 9, 'ST', 'Brazil', 23, 182, 'Right', 50, 81, false, 81, 82, 76, 83, 44, 74, undefined, 26, 10, 5, 9.2, 4.2, 5, 0, 80.5, 0.8, 4, 7.19],
  ['bha', 'Simon Adingra', 'Adingra', 24, 'RW', 'Ivory Coast', 23, 175, 'Right', 30, 77, false, 87, 72, 73, 81, 44, 62, undefined, 25, 4, 2, 3.7, 2.0, 5, 0, 79.2, 0.9, 2, 6.86],
  ['bha', 'Matt O\'Riley', 'O\'Riley', 33, 'CM', 'Denmark', 24, 187, 'Left', 28, 78, false, 72, 74, 80, 79, 68, 74, undefined, 20, 2, 3, 2.1, 2.7, 4, 0, 85.4, 1.5, 2, 6.91],

  // ───────── NOTTINGHAM FOREST ─────────
  ['nfo', 'Matz Sels', 'Sels', 26, 'GK', 'Belgium', 32, 188, 'Right', 10, 81, true, 48, 24, 66, 44, 38, 76, 82, 35, 0, 0, 0, 0.0, 14, 106, 70.4, 0.1, 2, 7.34],
  ['nfo', 'Ola Aina', 'Aina', 34, 'RB', 'Nigeria', 28, 184, 'Right', 18, 79, true, 84, 60, 74, 77, 78, 78, undefined, 33, 2, 2, 1.2, 1.9, 13, 0, 81.2, 2.3, 4, 7.16],
  ['nfo', 'Nikola Milenkovic', 'Milenkovic', 31, 'CB', 'Serbia', 27, 195, 'Right', 28, 82, true, 66, 52, 68, 60, 84, 88, undefined, 34, 4, 1, 2.9, 0.5, 13, 0, 84.8, 1.9, 6, 7.31],
  ['nfo', 'Murillo', 'Murillo', 5, 'CB', 'Brazil', 22, 184, 'Left', 55, 83, true, 78, 56, 76, 74, 84, 84, undefined, 35, 2, 1, 1.5, 0.8, 14, 0, 84.1, 2.2, 5, 7.38],
  ['nfo', 'Neco Williams', 'Williams', 7, 'LB', 'Wales', 23, 183, 'Right', 18, 77, true, 82, 62, 74, 76, 75, 73, undefined, 31, 1, 3, 1.0, 2.6, 11, 0, 80.5, 2.2, 5, 6.98],
  ['nfo', 'Elliot Anderson', 'Anderson', 8, 'CM', 'England', 22, 179, 'Right', 35, 79, true, 76, 68, 79, 80, 73, 74, undefined, 33, 2, 6, 2.0, 5.1, 11, 0, 83.2, 2.3, 6, 7.16],
  ['nfo', 'Ryan Yates', 'Yates', 22, 'CDM', 'England', 27, 190, 'Right', 14, 77, true, 68, 60, 72, 68, 77, 83, undefined, 32, 2, 1, 2.1, 1.0, 10, 0, 82.6, 2.5, 8, 6.94],
  ['nfo', 'Morgan Gibbs-White', 'Gibbs-White', 10, 'CAM', 'England', 25, 178, 'Right', 55, 83, true, 80, 77, 84, 85, 58, 72, undefined, 32, 6, 9, 5.2, 7.6, 10, 0, 79.4, 1.4, 6, 7.35],
  ['nfo', 'Anthony Elanga', 'Elanga', 21, 'RW', 'Sweden', 22, 178, 'Right', 32, 79, true, 92, 74, 74, 80, 46, 67, undefined, 35, 5, 9, 4.9, 6.8, 10, 0, 76.2, 0.9, 2, 7.19],
  ['nfo', 'Callum Hudson-Odoi', 'Hudson-Odoi', 14, 'LW', 'England', 24, 177, 'Right', 28, 79, true, 85, 77, 76, 83, 44, 65, undefined, 30, 6, 3, 4.6, 2.9, 9, 0, 82.1, 0.9, 2, 7.08],
  ['nfo', 'Chris Wood', 'Wood', 11, 'ST', 'New Zealand', 33, 191, 'Right', 12, 82, true, 66, 86, 68, 69, 42, 86, undefined, 34, 19, 3, 14.8, 2.0, 10, 0, 72.4, 0.5, 1, 7.42],
  ['nfo', 'Nicolas Dominguez', 'Dominguez', 16, 'CM', 'Argentina', 26, 179, 'Right', 18, 77, false, 72, 66, 77, 76, 75, 74, undefined, 28, 1, 2, 1.2, 1.5, 8, 0, 84.1, 2.4, 5, 6.91],
  ['nfo', 'Taiwo Awoniyi', 'Awoniyi', 9, 'ST', 'Nigeria', 27, 183, 'Right', 22, 77, false, 81, 76, 66, 72, 38, 84, undefined, 24, 4, 1, 4.2, 0.9, 5, 0, 70.6, 0.6, 2, 6.72],
  ['nfo', 'Danilo', 'Danilo', 28, 'CDM', 'Brazil', 23, 177, 'Left', 24, 77, false, 77, 64, 75, 78, 75, 74, undefined, 16, 1, 2, 0.9, 1.4, 4, 0, 82.9, 2.0, 3, 6.84],

  // ───────── WEST HAM UNITED ─────────
  ['whu', 'Alphonse Areola', 'Areola', 23, 'GK', 'France', 31, 195, 'Right', 12, 79, true, 48, 22, 64, 44, 36, 78, 80, 26, 0, 0, 0, 0.0, 6, 86, 73.1, 0.1, 1, 6.86],
  ['whu', 'Aaron Wan-Bissaka', 'Wan-Bissaka', 29, 'RB', 'England', 27, 183, 'Right', 24, 80, true, 83, 52, 72, 78, 82, 76, undefined, 32, 2, 3, 1.1, 2.4, 7, 0, 82.4, 3.0, 4, 7.12],
  ['whu', 'Max Kilman', 'Kilman', 26, 'CB', 'England', 27, 194, 'Left', 35, 79, true, 68, 42, 74, 65, 81, 82, undefined, 34, 1, 1, 0.9, 0.6, 7, 0, 88.2, 1.6, 4, 6.96],
  ['whu', 'Jean-Clair Todibo', 'Todibo', 25, 'CB', 'France', 25, 190, 'Right', 35, 80, true, 78, 46, 74, 71, 81, 82, undefined, 25, 0, 0, 0.7, 0.3, 6, 0, 89.1, 1.8, 5, 6.92],
  ['whu', 'Emerson Palmieri', 'Emerson', 33, 'LB', 'Italy', 30, 176, 'Left', 12, 78, true, 79, 64, 76, 78, 74, 72, undefined, 30, 2, 2, 1.4, 2.0, 6, 0, 84.3, 2.0, 6, 6.88],
  ['whu', 'Edson Alvarez', 'Alvarez', 19, 'CDM', 'Mexico', 27, 187, 'Right', 30, 79, true, 68, 58, 75, 72, 81, 82, undefined, 28, 0, 1, 0.7, 0.9, 6, 0, 87.6, 2.8, 9, 6.84],
  ['whu', 'Tomas Soucek', 'Soucek', 28, 'CM', 'Czechia', 29, 192, 'Right', 22, 80, true, 64, 75, 74, 69, 79, 86, undefined, 33, 7, 2, 6.2, 1.5, 7, 0, 78.4, 2.2, 6, 7.05],
  ['whu', 'Lucas Paqueta', 'Paqueta', 10, 'CAM', 'Brazil', 27, 180, 'Left', 40, 82, true, 73, 77, 84, 86, 69, 76, undefined, 31, 4, 4, 3.9, 4.1, 6, 0, 82.9, 2.1, 9, 7.08],
  ['whu', 'Mohammed Kudus', 'Kudus', 14, 'LW', 'Ghana', 24, 177, 'Left', 50, 82, true, 86, 79, 76, 87, 56, 77, undefined, 30, 6, 4, 5.4, 3.6, 6, 0, 82.1, 1.6, 4, 7.14],
  ['whu', 'Jarrod Bowen', 'Bowen', 20, 'RW', 'England', 28, 175, 'Left', 50, 83, true, 85, 83, 78, 83, 56, 74, undefined, 31, 11, 7, 9.6, 5.9, 7, 0, 78.2, 1.3, 3, 7.36],
  ['whu', 'Niclas Fullkrug', 'Fullkrug', 11, 'ST', 'Germany', 31, 189, 'Right', 15, 79, true, 67, 82, 71, 72, 42, 84, undefined, 19, 5, 2, 4.8, 1.4, 4, 0, 74.6, 0.4, 2, 6.89],
  ['whu', 'Carlos Soler', 'Soler', 4, 'CM', 'Spain', 28, 180, 'Right', 20, 78, false, 70, 74, 80, 78, 66, 68, undefined, 26, 2, 2, 1.9, 2.0, 5, 0, 86.2, 1.4, 3, 6.81],
  ['whu', 'Crysencio Summerville', 'Summerville', 7, 'LW', 'Netherlands', 23, 174, 'Right', 26, 78, false, 88, 74, 74, 83, 40, 62, undefined, 22, 3, 2, 2.9, 1.9, 4, 0, 80.1, 0.9, 2, 6.85],
  ['whu', 'James Ward-Prowse', 'Ward-Prowse', 8, 'CM', 'England', 30, 173, 'Right', 16, 78, false, 64, 75, 84, 74, 68, 67, undefined, 24, 2, 4, 1.8, 3.7, 5, 0, 86.9, 1.5, 2, 6.91],

  // ───────── BOURNEMOUTH ─────────
  ['bou', 'Kepa Arrizabalaga', 'Kepa', 13, 'GK', 'Spain', 30, 188, 'Right', 12, 79, true, 50, 24, 74, 48, 36, 72, 80, 29, 0, 0, 0, 0.1, 8, 92, 77.4, 0.1, 2, 7.06],
  ['bou', 'Julian Araujo', 'Araujo', 22, 'RB', 'Mexico', 23, 178, 'Right', 14, 75, true, 82, 54, 72, 73, 72, 72, undefined, 24, 0, 1, 0.3, 1.2, 6, 0, 81.2, 2.1, 4, 6.81],
  ['bou', 'Illia Zabarnyi', 'Zabarnyi', 27, 'CB', 'Ukraine', 22, 189, 'Right', 40, 81, true, 76, 42, 72, 66, 82, 82, undefined, 34, 1, 0, 1.0, 0.3, 9, 0, 85.4, 1.9, 5, 7.18],
  ['bou', 'Dean Huijsen', 'Huijsen', 2, 'CB', 'Spain', 19, 197, 'Both', 42, 80, true, 73, 54, 78, 70, 81, 79, undefined, 28, 3, 1, 2.1, 0.7, 8, 0, 86.9, 1.8, 6, 7.21],
  ['bou', 'Milos Kerkez', 'Kerkez', 3, 'LB', 'Hungary', 21, 180, 'Left', 35, 80, true, 88, 62, 76, 79, 76, 76, undefined, 34, 2, 5, 1.7, 4.3, 9, 0, 81.6, 2.2, 6, 7.19],
  ['bou', 'Ryan Christie', 'Christie', 10, 'CDM', 'Scotland', 29, 178, 'Left', 18, 79, true, 77, 70, 78, 79, 73, 74, undefined, 31, 2, 4, 2.1, 3.8, 8, 0, 83.2, 2.6, 6, 7.11],
  ['bou', 'Tyler Adams', 'Adams', 12, 'CDM', 'USA', 26, 175, 'Right', 22, 78, true, 75, 56, 75, 72, 79, 76, undefined, 24, 0, 2, 0.5, 1.6, 7, 0, 85.8, 3.1, 5, 7.04],
  ['bou', 'Justin Kluivert', 'Kluivert', 19, 'CAM', 'Netherlands', 25, 171, 'Right', 30, 80, true, 86, 80, 76, 82, 52, 66, undefined, 32, 12, 6, 9.8, 4.9, 8, 0, 79.6, 1.5, 6, 7.29],
  ['bou', 'Antoine Semenyo', 'Semenyo', 24, 'RW', 'Ghana', 25, 185, 'Both', 38, 80, true, 87, 79, 72, 82, 52, 84, undefined, 34, 9, 5, 8.9, 4.2, 8, 0, 77.2, 1.4, 7, 7.22],
  ['bou', 'Dango Ouattara', 'Ouattara', 11, 'LW', 'Burkina Faso', 23, 177, 'Left', 24, 78, true, 89, 74, 72, 80, 50, 73, undefined, 30, 7, 4, 6.4, 3.1, 7, 0, 76.9, 1.3, 4, 7.09],
  ['bou', 'Evanilson', 'Evanilson', 9, 'ST', 'Brazil', 25, 183, 'Right', 40, 79, true, 78, 80, 71, 78, 42, 79, undefined, 28, 9, 3, 8.6, 2.2, 6, 0, 75.4, 0.7, 3, 7.06],
  ['bou', 'Marcus Tavernier', 'Tavernier', 16, 'LW', 'England', 25, 178, 'Left', 20, 77, false, 80, 73, 77, 78, 60, 73, undefined, 27, 3, 5, 2.9, 4.1, 6, 0, 79.8, 1.5, 3, 6.96],
  ['bou', 'Lewis Cook', 'Cook', 4, 'CM', 'England', 28, 175, 'Right', 18, 78, false, 73, 60, 79, 77, 76, 72, undefined, 32, 1, 3, 1.0, 2.6, 8, 0, 86.2, 2.4, 7, 7.01],
  ['bou', 'Marcos Senesi', 'Senesi', 5, 'CB', 'Argentina', 27, 185, 'Left', 22, 78, false, 68, 48, 74, 65, 79, 80, undefined, 20, 0, 1, 0.7, 0.8, 5, 0, 85.1, 1.9, 4, 6.95],

  // ───────── BRENTFORD ─────────
  ['bre', 'Mark Flekken', 'Flekken', 1, 'GK', 'Netherlands', 31, 195, 'Right', 12, 79, true, 48, 26, 76, 46, 36, 76, 80, 34, 0, 2, 0, 0.8, 7, 124, 76.4, 0.1, 2, 7.12],
  ['bre', 'Sepp van den Berg', 'Van den Berg', 4, 'RB', 'Netherlands', 23, 192, 'Right', 22, 76, true, 76, 42, 70, 62, 77, 79, undefined, 28, 0, 1, 0.8, 0.5, 6, 0, 84.1, 1.8, 4, 6.92],
  ['bre', 'Nathan Collins', 'Collins', 22, 'CB', 'Ireland', 23, 193, 'Right', 28, 79, true, 70, 48, 72, 63, 80, 84, undefined, 35, 2, 2, 2.0, 1.1, 7, 0, 85.2, 1.9, 5, 7.11],
  ['bre', 'Ethan Pinnock', 'Pinnock', 5, 'CB', 'Jamaica', 31, 194, 'Left', 12, 78, true, 66, 46, 68, 60, 80, 85, undefined, 29, 2, 0, 1.9, 0.3, 6, 0, 84.7, 1.5, 3, 7.01],
  ['bre', 'Keane Lewis-Potter', 'Lewis-Potter', 23, 'LB', 'England', 23, 170, 'Right', 20, 76, true, 83, 68, 73, 78, 69, 68, undefined, 32, 2, 3, 1.8, 2.4, 6, 0, 80.3, 1.7, 3, 6.95],
  ['bre', 'Christian Norgaard', 'Norgaard', 6, 'CDM', 'Denmark', 30, 187, 'Right', 15, 79, true, 64, 66, 77, 71, 80, 81, undefined, 32, 4, 3, 3.1, 2.2, 7, 0, 84.6, 2.7, 7, 7.14],
  ['bre', 'Vitaly Janelt', 'Janelt', 27, 'CM', 'Germany', 26, 184, 'Left', 22, 78, true, 72, 68, 77, 75, 76, 76, undefined, 33, 2, 3, 1.8, 2.5, 6, 0, 84.2, 2.1, 6, 6.98],
  ['bre', 'Mikkel Damsgaard', 'Damsgaard', 24, 'CAM', 'Denmark', 24, 180, 'Right', 30, 79, true, 76, 72, 82, 82, 56, 62, undefined, 33, 3, 9, 2.9, 7.8, 6, 0, 82.9, 1.6, 3, 7.26],
  ['bre', 'Bryan Mbeumo', 'Mbeumo', 19, 'RW', 'Cameroon', 25, 171, 'Left', 55, 83, true, 87, 84, 79, 83, 52, 75, undefined, 35, 17, 6, 13.4, 5.8, 7, 0, 78.6, 1.2, 3, 7.51],
  ['bre', 'Kevin Schade', 'Schade', 7, 'LW', 'Germany', 23, 185, 'Right', 26, 77, true, 92, 75, 70, 78, 42, 72, undefined, 30, 7, 3, 6.1, 2.4, 5, 0, 74.8, 0.9, 4, 6.99],
  ['bre', 'Yoane Wissa', 'Wissa', 11, 'ST', 'DR Congo', 28, 176, 'Right', 35, 81, true, 83, 82, 73, 80, 48, 74, undefined, 32, 15, 3, 12.9, 2.6, 6, 0, 77.2, 0.9, 4, 7.36],
  ['bre', 'Mathias Jensen', 'Jensen', 8, 'CM', 'Denmark', 29, 180, 'Right', 18, 77, false, 68, 66, 81, 76, 68, 64, undefined, 25, 1, 4, 1.0, 3.3, 4, 0, 84.1, 1.3, 2, 6.84],
  ['bre', 'Yehor Yarmoliuk', 'Yarmoliuk', 18, 'CM', 'Ukraine', 20, 179, 'Right', 14, 74, false, 76, 62, 74, 75, 69, 70, undefined, 26, 0, 1, 0.6, 1.1, 4, 0, 85.4, 1.8, 4, 6.76],
  ['bre', 'Fabio Carvalho', 'Carvalho', 14, 'CAM', 'Portugal', 22, 170, 'Right', 18, 75, false, 78, 72, 76, 79, 44, 58, undefined, 21, 3, 2, 2.4, 1.8, 3, 0, 82.0, 0.8, 2, 6.78],

  // ───────── FULHAM ─────────
  ['ful', 'Bernd Leno', 'Leno', 1, 'GK', 'Germany', 32, 190, 'Right', 14, 82, true, 52, 24, 72, 48, 38, 76, 82, 35, 0, 0, 0, 0.1, 9, 102, 81.4, 0.1, 2, 7.12],
  ['ful', 'Kenny Tete', 'Tete', 2, 'RB', 'Netherlands', 29, 180, 'Right', 12, 78, true, 78, 52, 73, 73, 79, 78, undefined, 24, 0, 2, 0.5, 1.8, 6, 0, 83.2, 2.5, 5, 7.01],
  ['ful', 'Joachim Andersen', 'Andersen', 5, 'CB', 'Denmark', 28, 192, 'Right', 30, 80, true, 64, 48, 80, 65, 81, 83, undefined, 30, 1, 1, 1.0, 0.9, 8, 0, 86.7, 1.5, 5, 7.04],
  ['ful', 'Calvin Bassey', 'Bassey', 3, 'CB', 'Nigeria', 25, 185, 'Left', 28, 79, true, 81, 46, 72, 69, 79, 85, undefined, 33, 1, 0, 0.9, 0.4, 8, 0, 88.2, 1.7, 6, 7.06],
  ['ful', 'Antonee Robinson', 'Robinson', 33, 'LB', 'USA', 27, 183, 'Left', 35, 82, true, 90, 56, 79, 78, 78, 80, undefined, 35, 0, 10, 0.6, 8.2, 9, 0, 81.9, 2.6, 6, 7.36],
  ['ful', 'Sander Berge', 'Berge', 16, 'CDM', 'Norway', 27, 195, 'Right', 24, 79, true, 68, 62, 78, 77, 79, 86, undefined, 30, 1, 1, 0.9, 1.1, 8, 0, 89.2, 2.2, 5, 7.09],
  ['ful', 'Sasa Lukic', 'Lukic', 20, 'CM', 'Serbia', 28, 182, 'Right', 15, 77, true, 70, 64, 78, 76, 74, 75, undefined, 30, 1, 2, 1.2, 1.8, 7, 0, 86.9, 2.3, 8, 6.94],
  ['ful', 'Emile Smith Rowe', 'Smith Rowe', 32, 'CAM', 'England', 24, 182, 'Right', 32, 79, true, 78, 76, 79, 82, 52, 66, undefined, 31, 6, 3, 5.1, 2.9, 6, 0, 86.4, 1.0, 2, 7.02],
  ['ful', 'Adama Traore', 'Traore', 11, 'RW', 'Spain', 29, 178, 'Right', 12, 77, true, 94, 68, 70, 82, 38, 86, undefined, 33, 2, 6, 2.9, 5.4, 6, 0, 74.8, 0.7, 3, 6.92],
  ['ful', 'Alex Iwobi', 'Iwobi', 17, 'LW', 'Nigeria', 28, 180, 'Right', 28, 80, true, 81, 74, 80, 82, 62, 72, undefined, 35, 7, 6, 5.9, 5.2, 7, 0, 83.4, 1.5, 2, 7.21],
  ['ful', 'Raul Jimenez', 'Jimenez', 7, 'ST', 'Mexico', 33, 187, 'Right', 6, 78, true, 66, 81, 74, 75, 48, 78, undefined, 33, 10, 3, 9.4, 2.4, 6, 0, 76.2, 0.6, 4, 7.08],
  ['ful', 'Andreas Pereira', 'Pereira', 18, 'CAM', 'Brazil', 29, 178, 'Right', 20, 78, false, 74, 74, 81, 79, 58, 66, undefined, 30, 2, 4, 2.3, 4.1, 5, 0, 81.8, 1.3, 6, 6.91],
  ['ful', 'Rodrigo Muniz', 'Muniz', 9, 'ST', 'Brazil', 23, 185, 'Right', 22, 77, false, 75, 78, 65, 73, 38, 81, undefined, 26, 6, 1, 5.8, 0.9, 4, 0, 72.1, 0.5, 2, 6.86],
  ['ful', 'Harry Wilson', 'Wilson', 8, 'RW', 'Wales', 27, 173, 'Left', 18, 77, false, 78, 78, 77, 79, 48, 62, undefined, 25, 5, 2, 3.8, 2.1, 4, 0, 80.5, 0.8, 3, 6.94],

  // ───────── CRYSTAL PALACE ─────────
  ['cry', 'Dean Henderson', 'Henderson', 1, 'GK', 'England', 27, 188, 'Right', 18, 79, true, 54, 24, 68, 46, 36, 76, 80, 35, 0, 0, 0, 0.0, 11, 98, 73.8, 0.1, 3, 7.12],
  ['cry', 'Maxence Lacroix', 'Lacroix', 5, 'CB', 'France', 24, 190, 'Right', 25, 79, true, 84, 42, 70, 65, 80, 81, undefined, 31, 1, 1, 0.9, 0.5, 10, 0, 86.2, 1.8, 4, 7.09],
  ['cry', 'Marc Guehi', 'Guehi', 6, 'CB', 'England', 24, 182, 'Right', 55, 82, true, 76, 46, 75, 70, 83, 81, undefined, 33, 3, 2, 2.1, 1.0, 11, 0, 88.4, 1.7, 5, 7.22],
  ['cry', 'Chris Richards', 'Richards', 26, 'CB', 'USA', 24, 188, 'Right', 16, 76, true, 74, 40, 69, 64, 78, 79, undefined, 24, 0, 0, 0.5, 0.3, 8, 0, 85.1, 1.6, 3, 6.89],
  ['cry', 'Daniel Munoz', 'Munoz', 12, 'RB', 'Colombia', 28, 181, 'Right', 26, 80, true, 83, 66, 74, 76, 78, 80, undefined, 34, 4, 4, 3.4, 3.2, 10, 0, 79.4, 2.7, 8, 7.24],
  ['cry', 'Tyrick Mitchell', 'Mitchell', 3, 'LB', 'England', 25, 174, 'Left', 22, 78, true, 81, 52, 72, 75, 78, 76, undefined, 34, 0, 4, 0.5, 3.0, 10, 0, 79.8, 2.4, 5, 6.96],
  ['cry', 'Adam Wharton', 'Wharton', 20, 'CDM', 'England', 21, 182, 'Left', 45, 80, true, 70, 62, 83, 78, 77, 72, undefined, 22, 0, 3, 0.6, 2.8, 7, 0, 85.6, 2.3, 4, 7.16],
  ['cry', 'Jefferson Lerma', 'Lerma', 8, 'CM', 'Colombia', 30, 179, 'Right', 16, 78, true, 69, 64, 74, 72, 79, 82, undefined, 31, 0, 1, 0.8, 0.9, 9, 0, 83.2, 2.4, 7, 6.92],
  ['cry', 'Ismaila Sarr', 'Sarr', 7, 'RW', 'Senegal', 26, 185, 'Right', 28, 79, true, 90, 76, 72, 80, 46, 73, undefined, 34, 8, 6, 7.9, 4.8, 9, 0, 76.9, 1.1, 3, 7.14],
  ['cry', 'Eberechi Eze', 'Eze', 10, 'CAM', 'England', 26, 178, 'Right', 60, 83, true, 82, 80, 81, 87, 50, 68, undefined, 31, 8, 8, 7.6, 6.9, 8, 0, 80.2, 1.2, 3, 7.36],
  ['cry', 'Jean-Philippe Mateta', 'Mateta', 14, 'ST', 'France', 27, 192, 'Right', 32, 81, true, 78, 83, 68, 74, 38, 85, undefined, 34, 14, 2, 12.6, 1.8, 9, 0, 73.1, 0.5, 3, 7.28],
  ['cry', 'Will Hughes', 'Hughes', 19, 'CM', 'England', 29, 185, 'Left', 10, 76, false, 64, 58, 76, 74, 75, 74, undefined, 29, 0, 2, 0.5, 1.9, 7, 0, 82.8, 2.5, 9, 6.89],
  ['cry', 'Eddie Nketiah', 'Nketiah', 9, 'ST', 'England', 25, 180, 'Right', 25, 76, false, 81, 76, 68, 76, 40, 70, undefined, 24, 4, 1, 4.1, 0.9, 4, 0, 77.4, 0.6, 2, 6.68],
  ['cry', 'Daichi Kamada', 'Kamada', 18, 'CAM', 'Japan', 28, 184, 'Right', 16, 77, false, 74, 72, 78, 79, 58, 66, undefined, 27, 1, 2, 1.6, 2.0, 5, 0, 81.9, 1.4, 3, 6.72],

  // ───────── WOLVERHAMPTON WANDERERS ─────────
  ['wol', 'Jose Sa', 'Sa', 1, 'GK', 'Portugal', 32, 192, 'Right', 10, 78, true, 48, 22, 64, 42, 38, 76, 79, 28, 0, 0, 0, 0.1, 6, 86, 72.1, 0.1, 2, 6.84],
  ['wol', 'Santiago Bueno', 'Bueno', 4, 'CB', 'Uruguay', 26, 190, 'Right', 14, 75, true, 66, 40, 68, 60, 76, 78, undefined, 26, 0, 0, 0.5, 0.2, 5, 0, 84.3, 1.6, 4, 6.76],
  ['wol', 'Toti Gomes', 'Toti', 24, 'CB', 'Portugal', 26, 187, 'Left', 20, 76, true, 76, 44, 69, 64, 77, 81, undefined, 29, 0, 1, 0.7, 0.6, 6, 0, 85.4, 1.8, 5, 6.82],
  ['wol', 'Emmanuel Agbadou', 'Agbadou', 12, 'CB', 'Ivory Coast', 27, 192, 'Right', 22, 77, true, 72, 42, 70, 64, 78, 84, undefined, 16, 0, 0, 0.4, 0.2, 5, 0, 86.2, 1.9, 3, 6.96],
  ['wol', 'Nelson Semedo', 'Semedo', 22, 'RB', 'Portugal', 31, 177, 'Right', 12, 78, true, 84, 58, 74, 79, 75, 73, undefined, 32, 0, 4, 0.9, 3.2, 6, 0, 82.8, 2.3, 7, 6.94],
  ['wol', 'Rayan Ait-Nouri', 'Ait-Nouri', 3, 'LB', 'Algeria', 23, 180, 'Left', 38, 80, true, 85, 68, 76, 84, 72, 72, undefined, 34, 4, 6, 3.1, 4.9, 6, 0, 82.1, 2.4, 8, 7.18],
  ['wol', 'Andre', 'Andre', 7, 'CDM', 'Brazil', 23, 176, 'Right', 28, 79, true, 73, 60, 79, 78, 78, 76, undefined, 31, 0, 1, 0.6, 1.1, 6, 0, 90.4, 2.6, 6, 7.06],
  ['wol', 'Joao Gomes', 'Gomes', 8, 'CM', 'Brazil', 24, 176, 'Right', 40, 80, true, 76, 66, 76, 77, 81, 80, undefined, 33, 3, 2, 2.4, 1.8, 6, 0, 84.9, 3.2, 10, 7.14],
  ['wol', 'Matheus Cunha', 'Cunha', 10, 'CAM', 'Brazil', 25, 183, 'Right', 60, 84, true, 84, 83, 81, 86, 52, 78, undefined, 31, 15, 6, 10.4, 5.1, 6, 0, 80.2, 1.2, 5, 7.49],
  ['wol', 'Marshall Munetsi', 'Munetsi', 5, 'RW', 'Zimbabwe', 28, 188, 'Right', 15, 76, true, 77, 68, 71, 70, 72, 83, undefined, 16, 2, 1, 2.2, 1.0, 4, 0, 78.9, 1.6, 3, 6.89],
  ['wol', 'Jorgen Strand Larsen', 'Strand Larsen', 9, 'ST', 'Norway', 25, 193, 'Right', 30, 79, true, 74, 80, 68, 73, 38, 84, undefined, 33, 12, 3, 10.8, 2.2, 6, 0, 74.1, 0.5, 4, 7.12],
  ['wol', 'Pablo Sarabia', 'Sarabia', 21, 'CAM', 'Spain', 32, 174, 'Left', 8, 77, false, 70, 76, 80, 79, 48, 62, undefined, 22, 3, 3, 2.5, 2.4, 3, 0, 81.2, 0.8, 2, 6.81],
  ['wol', 'Goncalo Guedes', 'Guedes', 29, 'LW', 'Portugal', 28, 179, 'Right', 12, 76, false, 81, 76, 73, 78, 42, 68, undefined, 25, 3, 2, 2.8, 1.7, 3, 0, 76.4, 0.6, 2, 6.72],
  ['wol', 'Hwang Hee-chan', 'Hwang', 11, 'ST', 'South Korea', 29, 177, 'Right', 20, 77, false, 82, 76, 72, 77, 46, 74, undefined, 20, 3, 1, 3.1, 1.0, 3, 0, 77.2, 0.8, 2, 6.66],

  // ───────── EVERTON ─────────
  ['eve', 'Jordan Pickford', 'Pickford', 1, 'GK', 'England', 30, 185, 'Left', 22, 83, true, 54, 28, 72, 48, 40, 76, 83, 36, 0, 0, 0, 0.1, 12, 108, 66.8, 0.1, 4, 7.26],
  ['eve', 'Jake O\'Brien', 'O\'Brien', 15, 'RB', 'Ireland', 23, 197, 'Right', 18, 76, true, 70, 52, 68, 60, 77, 84, undefined, 21, 2, 1, 1.6, 0.7, 7, 0, 82.4, 1.7, 3, 6.96],
  ['eve', 'James Tarkowski', 'Tarkowski', 6, 'CB', 'England', 32, 185, 'Right', 12, 79, true, 58, 46, 67, 58, 82, 85, undefined, 35, 1, 1, 1.4, 0.4, 11, 0, 81.2, 2.0, 7, 7.08],
  ['eve', 'Jarrad Branthwaite', 'Branthwaite', 32, 'CB', 'England', 22, 195, 'Left', 55, 82, true, 76, 44, 72, 66, 83, 84, undefined, 29, 0, 1, 0.8, 0.5, 10, 0, 84.9, 1.8, 4, 7.19],
  ['eve', 'Vitalii Mykolenko', 'Mykolenko', 19, 'LB', 'Ukraine', 25, 180, 'Left', 26, 77, true, 76, 52, 72, 72, 78, 77, undefined, 33, 1, 2, 0.9, 1.6, 10, 0, 79.4, 2.4, 5, 6.94],
  ['eve', 'Idrissa Gueye', 'Gueye', 27, 'CDM', 'Senegal', 35, 174, 'Right', 6, 78, true, 68, 56, 75, 74, 82, 74, undefined, 34, 0, 2, 0.9, 1.5, 10, 0, 86.2, 3.6, 7, 7.12],
  ['eve', 'James Garner', 'Garner', 37, 'CM', 'England', 23, 182, 'Right', 22, 77, true, 71, 66, 78, 74, 75, 72, undefined, 24, 0, 2, 0.7, 1.8, 7, 0, 83.4, 2.3, 4, 6.92],
  ['eve', 'Abdoulaye Doucoure', 'Doucoure', 16, 'CM', 'Mali', 32, 184, 'Right', 10, 77, true, 74, 70, 72, 72, 73, 81, undefined, 30, 3, 2, 3.2, 1.8, 8, 0, 77.6, 1.7, 6, 6.86],
  ['eve', 'Jack Harrison', 'Harrison', 11, 'RW', 'England', 28, 175, 'Left', 16, 76, true, 80, 68, 74, 78, 60, 68, undefined, 31, 2, 2, 2.4, 2.2, 7, 0, 78.2, 1.5, 3, 6.79],
  ['eve', 'Iliman Ndiaye', 'Ndiaye', 10, 'LW', 'Senegal', 24, 180, 'Right', 28, 79, true, 82, 76, 75, 84, 52, 68, undefined, 31, 8, 2, 6.4, 2.0, 8, 0, 79.8, 1.4, 4, 7.14],
  ['eve', 'Beto', 'Beto', 14, 'ST', 'Guinea-Bissau', 27, 194, 'Right', 18, 77, true, 82, 76, 62, 69, 36, 85, undefined, 29, 8, 1, 7.6, 0.8, 6, 0, 68.4, 0.5, 4, 6.95],
  ['eve', 'Dwight McNeil', 'McNeil', 7, 'LW', 'England', 25, 183, 'Left', 25, 78, false, 72, 74, 80, 78, 58, 70, undefined, 22, 4, 5, 3.1, 4.4, 5, 0, 79.2, 1.4, 2, 7.06],
  ['eve', 'Dominic Calvert-Lewin', 'Calvert-Lewin', 9, 'ST', 'England', 27, 187, 'Right', 18, 76, false, 76, 75, 66, 70, 40, 82, undefined, 23, 4, 1, 4.8, 0.9, 5, 0, 71.2, 0.6, 2, 6.74],
  ['eve', 'Orel Mangala', 'Mangala', 8, 'CM', 'Belgium', 26, 178, 'Right', 16, 76, false, 68, 64, 76, 75, 74, 75, undefined, 19, 1, 0, 0.8, 0.6, 5, 0, 85.1, 2.0, 5, 6.84],

  // ───────── LEICESTER CITY ─────────
  ['lei', 'Mads Hermansen', 'Hermansen', 30, 'GK', 'Denmark', 24, 187, 'Right', 22, 78, true, 52, 24, 75, 46, 36, 74, 79, 27, 0, 0, 0, 0.0, 4, 106, 78.2, 0.1, 1, 6.92],
  ['lei', 'James Justin', 'Justin', 2, 'RB', 'England', 26, 183, 'Right', 16, 76, true, 81, 60, 71, 74, 73, 75, undefined, 32, 2, 2, 1.4, 1.9, 4, 0, 79.6, 1.9, 5, 6.72],
  ['lei', 'Wout Faes', 'Faes', 3, 'CB', 'Belgium', 26, 187, 'Right', 18, 75, true, 67, 44, 68, 60, 76, 79, undefined, 31, 1, 0, 1.0, 0.2, 4, 0, 85.2, 1.5, 6, 6.64],
  ['lei', 'Jannik Vestergaard', 'Vestergaard', 23, 'CB', 'Denmark', 32, 199, 'Right', 8, 74, true, 48, 42, 72, 54, 76, 84, undefined, 25, 0, 1, 0.8, 0.4, 3, 0, 87.9, 1.2, 5, 6.61],
  ['lei', 'Victor Kristiansen', 'Kristiansen', 16, 'LB', 'Denmark', 22, 181, 'Left', 15, 75, true, 78, 52, 72, 72, 73, 74, undefined, 29, 0, 2, 0.5, 2.0, 4, 0, 78.9, 2.1, 5, 6.68],
  ['lei', 'Wilfred Ndidi', 'Ndidi', 6, 'CDM', 'Nigeria', 28, 183, 'Right', 18, 78, true, 68, 58, 74, 72, 79, 81, undefined, 28, 1, 4, 1.4, 2.6, 4, 0, 83.2, 2.8, 6, 6.94],
  ['lei', 'Harry Winks', 'Winks', 8, 'CM', 'England', 28, 178, 'Right', 14, 75, true, 66, 56, 80, 74, 69, 64, undefined, 26, 0, 2, 0.6, 1.7, 3, 0, 88.6, 1.6, 5, 6.72],
  ['lei', 'Bilal El Khannouss', 'El Khannouss', 11, 'CAM', 'Morocco', 20, 180, 'Right', 28, 77, true, 77, 68, 79, 82, 50, 62, undefined, 30, 3, 4, 2.6, 3.8, 3, 0, 81.4, 1.1, 4, 6.91],
  ['lei', 'Facundo Buonanotte', 'Buonanotte', 40, 'RW', 'Argentina', 20, 174, 'Left', 25, 76, true, 78, 72, 76, 80, 52, 64, undefined, 29, 5, 2, 4.1, 2.2, 3, 0, 79.2, 1.4, 6, 6.86],
  ['lei', 'Stephy Mavididi', 'Mavididi', 10, 'LW', 'England', 26, 182, 'Right', 18, 75, true, 82, 73, 71, 78, 42, 68, undefined, 29, 5, 2, 4.3, 1.9, 3, 0, 77.6, 0.9, 3, 6.76],
  ['lei', 'Jamie Vardy', 'Vardy', 9, 'ST', 'England', 38, 179, 'Right', 2, 76, true, 78, 80, 68, 71, 38, 68, undefined, 32, 9, 3, 8.9, 2.4, 4, 0, 71.2, 0.5, 4, 6.89],
  ['lei', 'Jordan Ayew', 'Ayew', 18, 'RW', 'Ghana', 33, 182, 'Right', 5, 74, false, 70, 70, 71, 75, 58, 74, undefined, 28, 4, 2, 3.4, 1.6, 3, 0, 76.4, 1.3, 5, 6.74],
  ['lei', 'Boubakary Soumare', 'Soumare', 24, 'CDM', 'France', 25, 188, 'Right', 14, 74, false, 68, 56, 74, 72, 73, 79, undefined, 24, 0, 0, 0.4, 0.5, 3, 0, 86.4, 2.0, 6, 6.68],
  ['lei', 'Abdul Fatawu', 'Fatawu', 7, 'RW', 'Ghana', 20, 177, 'Left', 22, 75, false, 86, 70, 72, 79, 46, 66, undefined, 16, 1, 2, 1.2, 1.8, 2, 0, 76.8, 1.2, 3, 6.84],

  // ───────── IPSWICH TOWN ─────────
  ['ips', 'Arijanet Muric', 'Muric', 1, 'GK', 'Kosovo', 26, 198, 'Right', 10, 74, true, 48, 22, 68, 42, 34, 76, 75, 22, 0, 0, 0, 0.0, 3, 74, 72.1, 0.1, 2, 6.58],
  ['ips', 'Axel Tuanzebe', 'Tuanzebe', 40, 'RB', 'DR Congo', 27, 185, 'Right', 8, 73, true, 76, 40, 68, 63, 74, 76, undefined, 24, 0, 1, 0.3, 0.7, 3, 0, 82.4, 1.8, 4, 6.62],
  ['ips', 'Dara O\'Shea', 'O\'Shea', 26, 'CB', 'Ireland', 25, 188, 'Right', 15, 74, true, 66, 44, 68, 60, 75, 80, undefined, 32, 0, 1, 0.9, 0.4, 4, 0, 81.9, 1.6, 5, 6.72],
  ['ips', 'Jacob Greaves', 'Greaves', 24, 'CB', 'England', 24, 193, 'Left', 18, 74, true, 69, 42, 69, 61, 75, 81, undefined, 26, 1, 0, 1.0, 0.3, 4, 0, 83.4, 1.7, 6, 6.74],
  ['ips', 'Leif Davis', 'Davis', 3, 'LB', 'England', 25, 182, 'Left', 22, 76, true, 82, 58, 78, 75, 70, 72, undefined, 33, 1, 4, 1.1, 4.2, 4, 0, 77.6, 1.8, 5, 6.88],
  ['ips', 'Sam Morsy', 'Morsy', 5, 'CDM', 'Egypt', 33, 173, 'Right', 4, 73, true, 62, 58, 73, 69, 75, 78, undefined, 31, 1, 1, 0.9, 1.0, 4, 0, 82.6, 2.4, 9, 6.69],
  ['ips', 'Jens Cajuste', 'Cajuste', 12, 'CM', 'Sweden', 25, 188, 'Right', 12, 74, true, 72, 60, 73, 74, 72, 78, undefined, 27, 1, 1, 0.9, 1.1, 3, 0, 83.9, 2.1, 4, 6.76],
  ['ips', 'Omari Hutchinson', 'Hutchinson', 20, 'CAM', 'England', 21, 174, 'Left', 24, 76, true, 83, 72, 74, 82, 48, 62, undefined, 31, 4, 3, 3.8, 2.9, 3, 0, 78.9, 1.3, 4, 6.89],
  ['ips', 'Wes Burns', 'Burns', 7, 'RW', 'Wales', 30, 182, 'Right', 6, 72, true, 84, 66, 68, 72, 52, 68, undefined, 21, 1, 2, 1.2, 1.8, 2, 0, 75.4, 1.1, 4, 6.54],
  ['ips', 'Sammie Szmodics', 'Szmodics', 23, 'LW', 'Ireland', 29, 168, 'Right', 12, 74, true, 78, 74, 70, 75, 48, 64, undefined, 24, 5, 1, 4.4, 1.2, 2, 0, 76.2, 1.0, 3, 6.71],
  ['ips', 'Liam Delap', 'Delap', 19, 'ST', 'England', 22, 186, 'Right', 35, 78, true, 83, 79, 67, 76, 38, 84, undefined, 34, 11, 2, 9.6, 1.8, 4, 0, 72.1, 0.6, 8, 7.12],
  ['ips', 'Julio Enciso', 'Enciso', 9, 'CAM', 'Paraguay', 21, 173, 'Right', 22, 76, false, 81, 75, 74, 82, 44, 64, undefined, 20, 3, 2, 2.8, 1.9, 2, 0, 78.4, 0.9, 2, 6.86],
  ['ips', 'Jack Clarke', 'Clarke', 47, 'LW', 'England', 24, 181, 'Right', 18, 74, false, 80, 70, 72, 78, 42, 66, undefined, 28, 2, 3, 2.2, 2.6, 2, 0, 78.1, 0.8, 2, 6.69],
  ['ips', 'Kalvin Phillips', 'Phillips', 8, 'CDM', 'England', 29, 178, 'Right', 12, 73, false, 64, 58, 75, 69, 73, 74, undefined, 22, 0, 1, 0.4, 0.8, 3, 0, 84.8, 2.0, 6, 6.61],

  // ───────── SOUTHAMPTON ─────────
  ['sou', 'Aaron Ramsdale', 'Ramsdale', 30, 'GK', 'England', 26, 190, 'Right', 18, 77, true, 52, 24, 72, 46, 34, 74, 78, 29, 0, 0, 0, 0.0, 3, 122, 71.2, 0.1, 2, 6.84],
  ['sou', 'Yukinari Sugawara', 'Sugawara', 16, 'RB', 'Japan', 24, 179, 'Right', 14, 74, true, 78, 60, 73, 73, 70, 68, undefined, 29, 1, 2, 1.0, 2.1, 2, 0, 80.1, 1.6, 4, 6.58],
  ['sou', 'Jan Bednarek', 'Bednarek', 35, 'CB', 'Poland', 28, 189, 'Right', 10, 74, true, 62, 44, 68, 56, 75, 80, undefined, 31, 2, 0, 1.6, 0.2, 3, 0, 85.4, 1.5, 6, 6.64],
  ['sou', 'Taylor Harwood-Bellis', 'Harwood-Bellis', 6, 'CB', 'England', 23, 188, 'Right', 22, 75, true, 68, 46, 73, 62, 76, 78, undefined, 33, 2, 0, 1.4, 0.3, 3, 0, 86.2, 1.6, 6, 6.68],
  ['sou', 'Kyle Walker-Peters', 'Walker-Peters', 2, 'LB', 'England', 27, 173, 'Right', 20, 76, true, 82, 58, 74, 78, 74, 68, undefined, 32, 0, 3, 0.8, 2.6, 3, 0, 84.9, 2.1, 4, 6.84],
  ['sou', 'Flynn Downes', 'Downes', 4, 'CDM', 'England', 26, 178, 'Right', 18, 75, true, 70, 56, 76, 73, 76, 74, undefined, 28, 1, 1, 0.8, 1.0, 2, 0, 87.2, 2.3, 9, 6.72],
  ['sou', 'Mateus Fernandes', 'Fernandes', 18, 'CM', 'Portugal', 20, 178, 'Right', 22, 76, true, 78, 66, 76, 80, 68, 70, undefined, 33, 3, 4, 2.8, 3.2, 3, 0, 81.4, 2.1, 6, 6.91],
  ['sou', 'Joe Aribo', 'Aribo', 7, 'CM', 'Nigeria', 28, 183, 'Left', 8, 73, true, 72, 66, 72, 74, 66, 78, undefined, 30, 3, 1, 2.9, 1.0, 2, 0, 82.1, 1.4, 4, 6.62],
  ['sou', 'Tyler Dibling', 'Dibling', 33, 'RW', 'England', 18, 178, 'Left', 32, 76, true, 83, 70, 74, 83, 46, 68, undefined, 30, 4, 3, 3.4, 2.6, 2, 0, 79.4, 1.2, 4, 6.96],
  ['sou', 'Kamaldeen Sulemana', 'Sulemana', 20, 'LW', 'Ghana', 23, 175, 'Right', 14, 73, true, 92, 68, 68, 80, 38, 66, undefined, 24, 2, 2, 2.2, 1.8, 1, 0, 75.2, 0.8, 3, 6.64],
  ['sou', 'Paul Onuachu', 'Onuachu', 32, 'ST', 'Nigeria', 30, 201, 'Right', 9, 73, true, 56, 76, 60, 60, 34, 88, undefined, 24, 4, 1, 4.1, 0.7, 1, 0, 68.4, 0.3, 2, 6.62],
  ['sou', 'Cameron Archer', 'Archer', 19, 'ST', 'England', 23, 175, 'Right', 16, 74, false, 84, 74, 64, 74, 34, 66, undefined, 29, 4, 1, 4.4, 0.9, 2, 0, 72.8, 0.4, 1, 6.64],
  ['sou', 'Lesley Ugochukwu', 'Ugochukwu', 26, 'CDM', 'France', 20, 190, 'Right', 18, 73, false, 70, 56, 72, 70, 74, 80, undefined, 24, 1, 1, 0.8, 0.9, 2, 0, 84.1, 2.2, 5, 6.66],
  ['sou', 'Adam Armstrong', 'Armstrong', 9, 'ST', 'England', 28, 172, 'Right', 14, 73, false, 81, 72, 68, 73, 40, 66, undefined, 24, 3, 2, 3.0, 1.4, 1, 0, 74.1, 0.6, 2, 6.58],
];

export const EPL_PLAYERS: Player[] = RAW_PLAYERS.map((row, idx) => {
  const [
    clubId,
    name,
    shortName,
    number,
    detailedPos,
    nationality,
    age,
    heightCm,
    preferredFoot,
    marketValueM,
    overall,
    starter,
    pace,
    shooting,
    passing,
    dribbling,
    defending,
    physical,
    gk,
    appearances,
    goals,
    assists,
    xG,
    xA,
    cleanSheets,
    saves,
    passAccuracy,
    tacklesPer90,
    yellowCards,
    avgRating,
  ] = row;

  const shots =
    detailedPos === 'GK'
      ? 0
      : Math.max(goals + 2, Math.round(xG * (detailedPos === 'ST' ? 5.6 : 6.4)));

  return {
    id: slug(clubId, number, name),
    clubId,
    name,
    shortName,
    number,
    position: posGroup(detailedPos),
    detailedPos,
    nationality,
    age,
    heightCm,
    preferredFoot,
    marketValueM,
    overall,
    starter,
    attributes: {
      pace,
      shooting,
      passing,
      dribbling,
      defending,
      physical,
      gk,
    },
    stats: {
      appearances,
      goals,
      assists,
      xG,
      xA,
      shots,
      passAccuracy,
      tacklesPer90,
      interceptionsPer90: Number((tacklesPer90 * 0.58 + (detailedPos === 'CB' ? 0.6 : 0.15)).toFixed(1)),
      cleanSheets,
      saves,
      yellowCards,
      redCards: yellowCards >= 8 ? 1 : 0,
      avgRating,
    },
    form: formFromRating(avgRating, idx + 1),
  };
});

export function getClubPlayers(clubId: string): Player[] {
  return EPL_PLAYERS.filter((p) => p.clubId === clubId);
}

export function getClubStartingXI(clubId: string): Player[] {
  const clubPlayers = getClubPlayers(clubId);
  const starters = clubPlayers.filter((p) => p.starter);
  if (starters.length >= 11) return starters.slice(0, 11);
  return clubPlayers.slice(0, 11);
}

export function getClubBench(clubId: string): Player[] {
  return getClubPlayers(clubId).filter((p) => !p.starter);
}
