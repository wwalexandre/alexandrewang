// Os níveis "mundo" e "Brasil" do mapa 3D do S&OP e IBP (mapa-pcp.js). O mundo é um mapa-múndi de pontos com as
// 3 fábricas do grupo e as rotas de navio e de avião; o Brasil é uma placa em relevo com portos, aeroportos, a
// fábrica, os CDs, os clientes e os hospitais com consignação. Contornos simplificados, desenhados à mão em
// latitude e longitude (nenhum arquivo de mapa baixado). Cada local e cada rota fica num grupo próprio, para o mapa
// pintar o status, apagar o que está fora da BU e acender o que o visitante aponta.
import * as THREE from './vendor/three-pcp.min.js';
import { Montador, materiaisBase, std, rbox, cilG, esfG, capG, coneG, placaG, tex, texTraco, FONTE } from './mapa-pcp-cena.js';

// ---------------------------------------------------------------- contornos (longitude, latitude)
const TERRA = [
  // América do Norte e Central
  [[-166, 68.5], [-163, 70.5], [-156, 71.3], [-148, 70.3], [-141, 69.7], [-130, 70], [-120, 69], [-110, 68], [-98, 68.5], [-94, 71.5], [-86, 70], [-82, 66.5], [-86, 64], [-94, 61], [-93, 58.5], [-88, 56.5], [-82, 55], [-79, 51.5], [-77, 56], [-78, 59], [-77.5, 62.5], [-72, 61.5], [-65, 60], [-61, 56], [-57, 52], [-56, 49.5], [-59.5, 47.5], [-64, 46], [-61, 45], [-66, 43.5], [-70, 43.5], [-70.5, 41.5], [-74, 40.5], [-76, 38], [-76, 35.5], [-78, 33.8], [-81, 31.5], [-80.2, 27], [-80.4, 25.2], [-81.8, 26.5], [-82.8, 28.5], [-84.5, 30], [-88, 30.4], [-89.5, 29], [-91, 29.5], [-94, 29.6], [-97.2, 27.8], [-97.5, 25], [-97.7, 22], [-96, 19], [-94.5, 18.2], [-91, 18.8], [-90.4, 21], [-87, 21.4], [-87.6, 18], [-88.3, 15.8], [-84, 15.8], [-83.3, 12], [-83.7, 10.8], [-81.5, 8.8], [-79.5, 9.5], [-77.4, 8.6], [-78, 7.2], [-80.5, 7.4], [-82, 8.2], [-85.7, 9.9], [-85.7, 11], [-87.5, 13], [-91.4, 13.9], [-94, 16], [-96.5, 15.7], [-101, 17.3], [-105.5, 20.5], [-105.6, 23], [-109.5, 26], [-112.8, 31.3], [-114.8, 31.5], [-112.5, 28], [-110, 23.2], [-112, 24.8], [-114.3, 27.5], [-115.8, 30.3], [-117.1, 32.6], [-120.6, 34.5], [-122.5, 37.8], [-124.2, 40.4], [-124, 46.2], [-124.7, 48.4], [-123, 49], [-127.5, 50.7], [-130.5, 54.3], [-133.5, 58], [-138.5, 59.2], [-146, 60.5], [-151.5, 59.2], [-154, 57.2], [-157.7, 57.5], [-162, 55.2], [-163.8, 55], [-158.5, 58.8], [-162, 60], [-165.4, 61.8], [-166, 64.5], [-162, 64.5], [-166, 66]],
  [[-90, 73.5], [-80, 73.7], [-73, 71.5], [-68, 70], [-62, 67], [-64, 63.5], [-68, 62.5], [-73, 64.5], [-78, 64.4], [-81, 66], [-85, 68.5], [-89, 70.5]],
  [[-125, 72], [-118, 76], [-105, 77], [-96, 76.5], [-92, 74], [-100, 73], [-105, 69.5], [-115, 69.5], [-120, 71]],
  [[-73, 78], [-60, 82], [-40, 83.5], [-22, 82], [-19, 77], [-21, 72], [-22, 70], [-26, 68.2], [-33, 67.8], [-40, 65], [-43, 60], [-48, 61], [-51, 64], [-54, 67], [-53, 70.5], [-56, 73.5], [-60, 76], [-68, 77]],
  [[-84.9, 21.9], [-82, 23.2], [-80, 23], [-77.5, 21.8], [-75.7, 21], [-74.1, 20.2], [-77.4, 19.9], [-78, 20.7], [-81.8, 21.6]],
  [[-74.4, 18.4], [-72.8, 19.9], [-69.9, 19.7], [-68.4, 18.6], [-70, 18.2], [-71.4, 17.6], [-74.3, 18.3]],
  // América do Sul
  [[-77, 8.6], [-75.5, 10.5], [-72, 11.8], [-71.3, 10.5], [-70, 12.2], [-68, 10.6], [-64, 10.6], [-61.5, 10.5], [-60, 8.5], [-57.5, 6.2], [-54, 5.8], [-51.5, 4.2], [-50, 1.8], [-50.5, 0.5], [-48.5, -0.8], [-44.5, -2.4], [-41.5, -2.9], [-38.5, -3.7], [-35.3, -5.3], [-34.8, -7.5], [-35.3, -9.3], [-37.2, -11.2], [-38.9, -13.5], [-39.2, -17.7], [-40.3, -20.3], [-41.8, -22.6], [-43.5, -23.1], [-46.3, -24], [-48.5, -26], [-48.6, -28.5], [-50.2, -30.4], [-52.3, -32.4], [-53.4, -33.7], [-54.9, -34.9], [-57.3, -34.5], [-58.4, -34.6], [-57.6, -36.3], [-56.7, -36.6], [-57.6, -38.2], [-62.2, -38.8], [-62.3, -40.6], [-65, -41], [-64.2, -42.4], [-65.2, -45], [-67.5, -46.4], [-65.9, -48], [-69, -50.5], [-68.4, -52.4], [-71, -54], [-74.5, -52.5], [-75.5, -48.5], [-74, -44], [-73.6, -41], [-73.5, -37], [-71.6, -33], [-71.4, -28], [-70.4, -23], [-70.3, -18.4], [-71.4, -17.6], [-76.2, -13.8], [-78.9, -8.5], [-81.2, -5.8], [-81, -4], [-80, -2.5], [-80.8, -1], [-80, 0.8], [-78.7, 1.8], [-77.6, 4], [-77.3, 7]],
  // África e Madagascar
  [[-17.1, 21], [-16.5, 24], [-14.5, 26.2], [-13, 27.6], [-9.8, 29.5], [-9.6, 31], [-8.5, 33.3], [-6, 35.8], [-2, 35.1], [1, 36.5], [5, 36.8], [10, 37.2], [11, 35.5], [10.2, 34], [11.5, 33.2], [15.2, 32.3], [19.9, 30.6], [20.1, 32.2], [23, 32.6], [25, 31.8], [29, 30.9], [32.3, 31.3], [34.2, 31.2], [34.5, 29.5], [32.6, 29.9], [33.8, 27.5], [35.5, 24], [37.2, 21], [38.5, 18], [39.6, 15.5], [41.7, 13.2], [43.3, 12.4], [44.3, 10.4], [51.2, 11.8], [51.1, 10.5], [48.9, 5.3], [46, 1.8], [42, -1], [40.2, -2.8], [39.2, -6.5], [39.6, -10], [40.5, -14.8], [37, -17.6], [35.4, -22], [32.9, -25.9], [32.6, -28.6], [31, -29.9], [28, -32.8], [25.6, -34], [22, -34.2], [20, -34.8], [18.4, -34.1], [17.8, -31.5], [15.3, -27], [14.5, -22.5], [11.8, -17.5], [13.6, -12.3], [12.2, -6], [9.3, -1], [9.7, 2.5], [9.5, 3.8], [8.5, 4.5], [6, 4.3], [4.5, 6.2], [1.5, 6], [-2, 4.8], [-4.6, 5.2], [-7.5, 4.4], [-9.3, 5.5], [-11.5, 6.9], [-13.2, 8.5], [-15, 10.9], [-16.7, 12.4], [-17.2, 14.7], [-16.5, 16.2], [-16.1, 18.5], [-16.4, 19.6]],
  [[49.3, -12], [50.4, -15.4], [49.4, -17.5], [48, -22], [47, -24.9], [45.2, -25.5], [43.7, -23.5], [43.3, -21.5], [44.4, -19], [44, -17], [46.3, -15.8], [48, -13.6]],
  // Eurásia
  [[-9.5, 38.7], [-8.9, 41.9], [-9.3, 43], [-7.7, 43.7], [-1.8, 43.4], [-1.4, 46.2], [-4.6, 48], [-1.5, 48.7], [1.5, 50.2], [3, 51.2], [4.5, 52.5], [5.9, 53.4], [8.6, 53.8], [8.5, 55.4], [8.2, 57], [10.5, 57.6], [10.5, 55], [12.5, 54.4], [14, 54.1], [18.5, 54.7], [21.2, 55.2], [21.1, 56.8], [23.7, 57.3], [24.2, 59.4], [29.5, 60], [25, 60.3], [22.3, 60.4], [21.5, 61.8], [21.4, 63.4], [25.2, 65], [24.2, 65.8], [22.2, 65.7], [21.3, 64.5], [19, 63.4], [17.6, 62.3], [17.2, 61], [18.8, 59.8], [18.3, 59.2], [16.6, 57.8], [16.4, 56.6], [14.3, 55.4], [12.9, 55.5], [12.6, 56.4], [11.8, 58], [11.2, 59.1], [10.6, 59.6], [10.2, 59], [8, 58], [5.6, 58.6], [5, 60.2], [5, 62], [7.5, 63.2], [10, 64.4], [12.8, 66], [14, 67.8], [16, 68.6], [18.5, 69.8], [22, 70.3], [26, 71], [30, 70], [33, 69.3], [36, 69], [41, 67.5], [43, 66.4], [44, 68.4], [53.5, 68.4], [58, 68.8], [66, 69.2], [68.5, 68.2], [73, 68.8], [70, 73], [80, 73.5], [87, 74.9], [98, 76], [104, 77.7], [113, 76], [120, 73], [129, 71.5], [140, 72.5], [150, 71.5], [160, 70], [170, 69.8], [179.9, 69], [179.9, 65], [176, 62.5], [173, 61.7], [166, 60], [163, 58.5], [162, 56.2], [156.5, 51], [155.6, 55], [156.7, 57.5], [160, 61], [156, 61.6], [152, 59], [143, 59.3], [137, 54], [141, 53], [140.3, 48.5], [138, 46], [135.5, 43.5], [132, 43], [129.5, 41], [129.4, 37.5], [129.4, 35.5], [126.5, 34.4], [126.2, 37.5], [124.7, 38], [125.4, 39.5], [121.6, 39], [122, 40.5], [117.8, 39], [119, 37.2], [122.5, 37.4], [120.3, 36], [119.2, 34.8], [120.9, 32], [121.9, 30.8], [122, 29.8], [121.5, 28.3], [119.6, 25.7], [118, 24.5], [116.5, 22.9], [113.5, 22.2], [110.5, 21.2], [108.5, 21.7], [106.6, 20.2], [105.7, 18.5], [107.5, 16.4], [109, 13.8], [109.3, 11.5], [107.2, 10.4], [105.2, 8.7], [104.8, 9.8], [103.5, 10.5], [102.3, 12.2], [100.9, 12.6], [100, 13.4], [99.2, 10.4], [100.4, 7.4], [101.3, 6.9], [103.5, 4.5], [103.4, 2.5], [104.2, 1.4], [103.5, 1.3], [101.3, 2.8], [100.3, 5.5], [98.3, 8.4], [98.5, 10.5], [97.7, 16.5], [96.3, 16.7], [94.3, 16], [94.3, 18.5], [92.4, 20.7], [91.7, 22.5], [90.4, 22], [88.9, 21.6], [86.9, 20.8], [85, 19.4], [82.3, 16.6], [80.3, 15.8], [80.2, 13.4], [79.9, 10.3], [78.2, 8.9], [77.5, 8.1], [76.6, 8.9], [75.7, 11.3], [74.4, 14.6], [73.4, 16], [72.8, 19.3], [72.7, 21.5], [70.5, 20.8], [68.7, 23.3], [67.2, 24.6], [66.5, 25.4], [61.5, 25.2], [57.3, 25.8], [56.4, 27.1], [54.7, 26.5], [51.5, 27.9], [50.1, 30.2], [48.6, 30], [48.4, 28.5], [49.6, 26.9], [50.8, 24.8], [51.6, 24.1], [54, 24.1], [56, 26.1], [56.4, 24.9], [58.7, 23.6], [59.8, 22.5], [57.8, 19], [55.4, 17.6], [52.2, 15.9], [49.5, 14.6], [45, 12.8], [43.5, 12.7], [42.7, 15.4], [41.2, 19], [39.1, 21.6], [38.4, 23.9], [36.6, 26], [35.2, 28.1], [34.9, 29.5], [34.9, 32.6], [35.5, 33.9], [35.9, 35.5], [36.1, 36.7], [34.6, 36.8], [32.5, 36.1], [30.4, 36.3], [28.2, 36.7], [27.3, 37.9], [26.6, 39.5], [26.2, 40.3], [26, 40.8], [22.9, 40.6], [24, 38.2], [22.8, 36.4], [21.6, 36.9], [21.1, 38.4], [19.4, 40.3], [19.4, 41.8], [16.6, 43.3], [13.7, 45.1], [12.4, 45.3], [12.3, 44.4], [13.6, 43.5], [16, 41.4], [18.5, 40.2], [17, 39], [16.6, 38], [15.6, 38], [15.8, 40], [14, 40.8], [12.2, 41.8], [10.5, 42.9], [8.8, 44.4], [7, 43.6], [4.6, 43.4], [3, 43], [3.2, 41.9], [0.8, 41], [-0.3, 39.5], [0.2, 38.7], [-0.7, 37.6], [-2.1, 36.7], [-4.4, 36.7], [-5.6, 36], [-6.5, 36.9], [-7.4, 37.2], [-8.9, 37], [-8.8, 38.5]],
  // ilhas
  [[-5.7, 50], [1.4, 51.2], [1.7, 52.7], [0.2, 53.5], [-0.2, 54.5], [-1.6, 55.6], [-2, 57.7], [-3.3, 58.6], [-5, 58.6], [-6.2, 57.5], [-5.6, 56.3], [-4.8, 55], [-3, 54.2], [-3.4, 53.3], [-4.7, 52.8], [-4.2, 51.7], [-5.3, 51.7]],
  [[-6, 52.2], [-6.2, 54], [-5.9, 55.2], [-7.4, 55.3], [-8.6, 54.8], [-10, 54.1], [-9.8, 53], [-10.3, 51.9], [-9.4, 51.5], [-8, 51.7], [-6.4, 52.2]],
  [[-22.6, 63.9], [-24.3, 65.5], [-21.5, 66.2], [-16.4, 66.5], [-14.5, 65.8], [-13.6, 65], [-15, 64.3], [-18.7, 63.4]],
  [[130.2, 31.3], [131.3, 31.4], [132, 33.8], [134.6, 33.8], [135.7, 33.5], [136.9, 34.5], [138.8, 34.6], [139.8, 35], [140.9, 36], [140.9, 38], [141.8, 39.8], [141.4, 41.4], [140, 40.6], [139.9, 39.3], [139, 38], [137.3, 36.8], [136, 36], [133, 35.5], [131, 34.6], [129.6, 33.3]],
  [[140, 41.5], [141.6, 42.6], [143.2, 42], [145.5, 43.3], [144.5, 44], [141.8, 45.4], [141.4, 43.6], [139.9, 42.6]],
  [[120.1, 23], [120.7, 22], [121.6, 23.9], [121.9, 25.1], [121, 25.1], [120.2, 23.9]],
  [[120, 18.5], [122.3, 18.5], [122.2, 16.2], [124.2, 13.5], [121.5, 13.8], [120.6, 14.4], [119.8, 16.3]],
  [[122, 7.1], [124.3, 7.3], [125.6, 6], [126.5, 7.4], [125.4, 9.8], [123.6, 8.6]],
  [[95.3, 5.6], [97.5, 5.2], [100.4, 2.1], [103.8, -1], [106, -3.2], [105.9, -5.8], [104.5, -5.9], [102.3, -4], [101, -2.2], [99, 0.2], [97.6, 2.4]],
  [[105.2, -6.8], [106.5, -6], [108.6, -6.7], [111, -6.4], [112.7, -6.9], [114.6, -7.8], [114.4, -8.7], [111, -8.3], [108, -7.8], [106.4, -7.4]],
  [[109, 1.5], [109.6, -1], [110.2, -2.9], [111.9, -3.6], [114.5, -4], [116, -3.6], [116.6, -1.6], [118, 1], [117.9, 3.2], [119.2, 5.3], [117.6, 6.6], [116, 6.1], [115.4, 5], [114, 4.6], [112.8, 3.1], [111.2, 2.4], [110, 1.7]],
  [[119.4, -5.5], [120.4, -5.6], [120.4, -3], [121.1, -4.5], [123.2, -4.6], [121.6, -1.9], [123.4, -0.9], [124.9, 1.4], [120.9, 1.3], [119.7, 0.1], [119, -2.8]],
  [[131, -1.4], [134.2, -0.9], [137.3, -1.5], [141, -2.6], [145.7, -4.9], [147.9, -6.4], [147.3, -8], [150.6, -10.5], [146.1, -8.1], [143.7, -9.2], [141, -9.1], [138.8, -8.2], [137.6, -5], [135, -4.4], [132.5, -3.5]],
  [[113.5, -22], [114.2, -26.3], [115.7, -31.8], [115.1, -34.3], [117.9, -35.1], [123.5, -33.9], [126.1, -32.3], [131.3, -31.5], [134.2, -32.9], [137.7, -35.6], [138.6, -34.7], [140, -37.9], [143.5, -38.8], [146.3, -39.1], [150, -37.5], [150.7, -34.2], [153.1, -30.5], [153.6, -28.2], [153.1, -25.5], [150.8, -22.6], [146.3, -19], [145.4, -15], [143.6, -14.2], [142.5, -10.7], [141.6, -13], [141.7, -15.1], [140.6, -17.6], [139.2, -17.4], [135.9, -15], [136.9, -12.3], [132.6, -11.5], [130.2, -12.6], [129.4, -14.9], [127.1, -13.9], [125.4, -14.5], [122.2, -17.3], [121.1, -19.5], [118.8, -20.3], [116.7, -20.6]],
  [[144.6, -40.7], [148.3, -40.9], [148.3, -42.2], [146.9, -43.6], [145.4, -42.3]],
  [[172.7, -34.4], [174.6, -36], [175.9, -37.4], [178.5, -37.7], [177, -39.3], [176.9, -40], [175.3, -41.6], [174.6, -41.2], [175.2, -40.1], [173.8, -39.2], [174.6, -38.6], [174.3, -37], [173, -35.2]],
  [[172.6, -40.5], [174.3, -41.4], [173.8, -42.5], [172.7, -43.8], [171, -44.9], [170.7, -45.9], [169.3, -46.6], [166.5, -46], [168.4, -44.1], [170.5, -43], [171.5, -41.7]],
  [[79.9, 6.8], [80, 9.3], [81, 8.5], [81.9, 7], [81.2, 6.2], [80.1, 6]]
];
// mares fechados que ficam dentro do contorno da Eurásia
const AGUA = [
  [[27.5, 42.5], [28, 41.2], [29.2, 41.2], [31.3, 41.1], [33.4, 42], [35.2, 42], [36.9, 41.3], [38.4, 40.9], [40.1, 40.9], [41.6, 41.6], [41.5, 42.7], [39.9, 43.4], [37.3, 44.7], [38.2, 46.1], [36.6, 45.3], [33.5, 44.5], [32.5, 45.4], [33.5, 46], [31.7, 46.6], [30.2, 45.8], [29.6, 45.2], [28.7, 44.3], [28.4, 43.4]],
  [[46.7, 44.6], [47.4, 45.6], [49.2, 46.4], [51.2, 47.1], [53, 46.8], [53.2, 45.3], [51.3, 44.5], [50.9, 44], [52.7, 42.5], [52.7, 41.4], [52.9, 39.9], [53.9, 37.4], [51.2, 36.6], [49.3, 37.6], [49, 38.9], [49.6, 40.3], [48.6, 41.8], [47.5, 42.9]]
];
// Brasil: litoral do Oiapoque ao Chuí e a fronteira de volta para o norte
const BRASIL = [[-51.6, 4.4], [-51.1, 3.5], [-50.5, 1.9], [-49.9, 1.1], [-50, 0.6], [-48.4, -0.6], [-47.6, -0.6], [-46.2, -1], [-44.5, -2.4], [-43.3, -2.4], [-41.8, -2.85], [-39.9, -2.85], [-38.5, -3.7], [-37.2, -4.8], [-35.8, -5.1], [-35.2, -5.6], [-34.8, -7.2], [-34.9, -8.3], [-35.2, -9.2], [-36, -10.1], [-37, -11], [-38, -12.6], [-38.9, -13.5], [-39, -15], [-39.1, -17.6], [-39.7, -19.6], [-40.3, -20.3], [-41, -21.6], [-41.9, -22.4], [-42.8, -22.9], [-44, -23], [-45.2, -23.6], [-46.3, -24], [-47.5, -24.8], [-48.5, -25.9], [-48.6, -27], [-48.8, -28.6], [-49.8, -29.4], [-50.6, -30.6], [-51.8, -32], [-52.6, -33.1], [-53.4, -33.75],
  [-53.1, -32.6], [-53.7, -31.9], [-55.6, -30.9], [-56, -30.8], [-57.6, -30.2], [-56.4, -28.8], [-55.2, -27.8], [-53.8, -27.1], [-53.7, -26.1], [-54.6, -25.6], [-54.3, -24], [-55.4, -23.9], [-55.7, -22.6], [-57.9, -22.1], [-57.9, -20], [-58.2, -19.8], [-58.1, -17.5], [-60.2, -16.3], [-60.5, -15.1], [-60.2, -13.5], [-62.2, -12.8], [-63.6, -12.4], [-64.9, -12.2], [-65.4, -10.9], [-65.3, -9.8], [-66.6, -9.9], [-68, -10.6], [-69.6, -10.9], [-70.6, -11], [-70.6, -9.5], [-72.2, -10], [-73, -9.4], [-72.9, -8.6], [-73.8, -7.4], [-74, -7.5], [-73.1, -5], [-71.9, -4.4], [-70.6, -4.2], [-69.9, -4.2], [-69.4, -1.1], [-70, 0.6], [-69.2, 1], [-66.9, 1.25], [-66.3, 0.8], [-65.5, 0.7], [-64, 1.5], [-64.1, 2], [-63.4, 2.2], [-64.5, 3.8], [-64, 4.1], [-62.8, 4], [-62, 4.2], [-60.7, 4.8], [-60.6, 5.2], [-60.1, 5], [-59.5, 3.4], [-59.9, 2.4], [-59.5, 1.5], [-58.4, 1.5], [-57.3, 1.9], [-56, 1.9], [-55, 2.4], [-54.1, 2.1], [-52.9, 2.2], [-52.3, 3.3]];
// o Amazonas, da foz até Manaus (por onde sobe a cabotagem)
const AMAZONAS = [[-50.2, 0.1], [-51.5, -1.2], [-52.6, -1.8], [-54.7, -2.4], [-56.5, -2.6], [-58.4, -3.1], [-60.03, -3.14]];
// rotas pelo mar, com pontos de passagem para não cortar continente
const PASSAGEM = {
  'r-eu-mar': [[4.4, 51.2], [2.5, 51.4], [1.2, 50.8], [-1, 50.2], [-5.5, 49.2], [-10, 46], [-12, 40], [-15, 31], [-20, 20], [-27, 10], [-31, 0], [-33, -10], [-38, -20], [-46.3, -24]],
  'r-as-mar': [[120.6, 31.3], [122.5, 30.5], [123, 27], [120, 22.5], [115, 17], [110, 10], [106, 4], [104.3, 1.2], [100.5, 3.5], [97, 6], [90, 5.5], [80, 5], [70, -2], [60, -12], [50, -25], [40, -33], [30, -36.5], [18, -36], [5, -31], [-15, -28], [-35, -26], [-46.3, -24]],
  'd-santos-manaus': [[-46.3, -24], [-44, -24.6], [-41, -23.3], [-39.6, -20.5], [-38.2, -16], [-37.6, -12.5], [-34.5, -8.5], [-34.3, -5.5], [-37, -4], [-40, -2.5], [-44, -1.6], [-47.5, -0.2], [-49.6, 0.3], ...AMAZONAS.slice(1)],
  'd-santos-suape': [[-46.3, -24], [-44, -24.6], [-41, -23.3], [-39.6, -20.5], [-38.2, -16], [-37.6, -12.5], [-34.6, -8.5], [-34.96, -8.39]]
};

function dentro(lon, lat, poli) {
  let d = false;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
    const [xi, yi] = poli[i], [xj, yj] = poli[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) d = !d;
  }
  return d;
}
const caixaPoli = p => p.reduce((c, [x, y]) => [Math.min(c[0], x), Math.min(c[1], y), Math.max(c[2], x), Math.max(c[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
const TERRA_CX = TERRA.map(caixaPoli), AGUA_CX = AGUA.map(caixaPoli);
const naCaixa = (c, lon, lat) => lon >= c[0] && lon <= c[2] && lat >= c[1] && lat <= c[3];
function eTerra(lon, lat) {
  if (AGUA.some((p, i) => naCaixa(AGUA_CX[i], lon, lat) && dentro(lon, lat, p))) return false;
  return TERRA.some((p, i) => naCaixa(TERRA_CX[i], lon, lat) && dentro(lon, lat, p));
}

// ---------------------------------------------------------------- projeções (plana, latitude e longitude em linha reta)
const KM = 0.34;                                  // mundo: unidades por grau
const pMundo = (lon, lat, y = 0) => new THREE.Vector3(lon * KM, y, -(lat - 10) * KM);
const KBX = 1.5, KBZ = 1.55;                     // Brasil: unidades por grau
const pBrasil = (lon, lat, y = 0) => new THREE.Vector3((lon + 53) * KBX, y, -(lat + 14.5) * KBZ);
const TOPO_BR = 0.9;                              // altura da placa do Brasil
const TOPO_PONTO = 0.22;                          // altura dos pontos de terra do mundo

// textura do mar: grade de latitude e longitude, linhas do equador e do trópico e o nome dos oceanos
function texMar(w, h, opc) {
  return tex(w, h, (g, W, H) => {
    const grad = g.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H / 2, W * 0.62);
    grad.addColorStop(0, '#C9D8E4'); grad.addColorStop(1, '#B2C6D6');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    const X = lon => (lon - opc.lon0) / (opc.lon1 - opc.lon0) * W, Y = lat => (opc.lat1 - lat) / (opc.lat1 - opc.lat0) * H;
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 2;
    for (let lon = Math.ceil(opc.lon0 / opc.passo) * opc.passo; lon <= opc.lon1; lon += opc.passo) { g.beginPath(); g.moveTo(X(lon), 0); g.lineTo(X(lon), H); g.stroke(); }
    for (let lat = Math.ceil(opc.lat0 / opc.passo) * opc.passo; lat <= opc.lat1; lat += opc.passo) { g.beginPath(); g.moveTo(0, Y(lat)); g.lineTo(W, Y(lat)); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.stroke();
    g.setLineDash([14, 10]); g.strokeStyle = 'rgba(255,255,255,.8)';
    g.beginPath(); g.moveTo(0, Y(-23.44)); g.lineTo(W, Y(-23.44)); g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(60,86,112,.38)'; g.textAlign = 'center';
    (opc.nomes || []).forEach(([txt, lon, lat, px]) => { g.font = '600 ' + px + 'px ' + FONTE; if (g.letterSpacing !== undefined) g.letterSpacing = (px * 0.3) + 'px'; g.fillText(txt, X(lon), Y(lat)); });
  });
}

// ---------------------------------------------------------------- peças de cada local (frente para +z)
function fabricaMini(b, w, d) {
  b.cx(w, 0.5, d, 'branco', 0, 0, 0, 0.06);
  for (let i = 0; i < 3; i++) b.add(rbox(w / 3 - 0.04, 0.26, d * 0.96, 0.03), 'azulEsc', -w / 3 + i * w / 3, 0.58, 0, 0, 1, 1, 1, 0, 0.5);
  b.cil(0.08, 0.1, 1.15, 'branco', w / 2 - 0.2, 0, -d / 2 + 0.2, 12);
  b.cil(0.105, 0.105, 0.12, 'laranja', w / 2 - 0.2, 0.9, -d / 2 + 0.2, 12);
  b.cx(w * 0.3, 0.28, 0.04, 'grafite', -w * 0.18, 0, d / 2, 0.02);
}
function galpao(b, w, d, h, portas) {
  b.cx(w, h, d, 'branco', 0, 0, 0, 0.06);
  b.cx(w + 0.08, 0.08, d + 0.08, 'cinza', 0, h, 0, 0.03);
  for (let i = 0; i < portas; i++) b.cx(w / (portas * 2.2), h * 0.55, 0.04, 'grafite', -w / 2 + w * (i + 0.5) / portas, 0, d / 2, 0.015);
  b.cx(w * 0.92, 0.03, 0.22, 'amarelo', 0, 0, d / 2 + 0.16, 0.01);
}
function guindaste(b) {
  [[-0.32, -0.18], [0.32, -0.18], [-0.32, 0.18], [0.32, 0.18]].forEach(([x, z]) => b.cx(0.06, 0.85, 0.06, 'branco', x, 0, z, 0.02));
  b.cx(0.8, 0.08, 0.5, 'azulEsc', 0, 0.85, 0, 0.03);
  b.cx(0.1, 0.06, 0.9, 'azulEsc', 0, 0.9, 0.45, 0.02);
  [['azul', -0.2, 0], ['grafite', 0.18, 0], ['cinzaMed', 0, 0.2]].forEach(([c, x, y]) => b.cx(0.36, 0.18, 0.16, c, x - 0.05, y, -0.55, 0.02));
  b.cx(0.36, 0.18, 0.16, 'azul', 0.3, 0, -0.75, 0.02);
}
function aeroportoMini(b) {
  b.cx(1.5, 0.03, 0.34, 'grafite', 0, 0, 0.15, 0.02);
  for (let x = -0.6; x <= 0.6; x += 0.3) b.cx(0.14, 0.01, 0.03, 'branco', x, 0.03, 0.15, 0.005);
  b.cil(0.07, 0.09, 0.7, 'branco', -0.45, 0, -0.35, 12);
  b.cil(0.17, 0.13, 0.14, 'tela', -0.45, 0.7, -0.35, 12);
  b.cil(0.19, 0.19, 0.04, 'grafite', -0.45, 0.84, -0.35, 12);
  b.cx(0.6, 0.26, 0.34, 'branco', 0.35, 0, -0.35, 0.05);
}
function hospitalMini(b, kits) {
  b.cx(0.62, 0.5, 0.48, 'branco', 0, 0, 0, 0.05);
  b.cx(0.64, 0.05, 0.5, 'azul', 0, 0.5, 0, 0.02);
  b.cx(0.26, 0.02, 0.07, 'branco', 0, 0.55, 0, 0.005); b.cx(0.07, 0.02, 0.26, 'branco', 0, 0.55, 0, 0.005);
  b.cx(0.26, 0.2, 0.03, 'vidro', 0, 0.06, 0.24, 0.01);
  for (let i = 0; i < kits; i++) b.cx(0.16, 0.1, 0.12, 'kraft', 0.44, i * 0.1, 0.12 - (i % 2) * 0.02, 0.02);
}
function distribuidorMini(b) {
  b.cx(0.55, 0.05, 0.45, 'madeira', 0, 0, 0, 0.01);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) b.cx(0.25, 0.18, 0.2, 'kraft', -0.13 + i * 0.26, 0.05 + k * 0.19, -0.1 + j * 0.21, 0.02);
}
function redeMini(b) {
  b.cx(0.62, 0.36, 0.42, 'branco', 0, 0, 0, 0.04);
  b.cx(0.66, 0.05, 0.2, 'azul', 0, 0.3, 0.27, 0.02);
  b.cx(0.5, 0.18, 0.03, 'vidro', 0, 0.05, 0.215, 0.01);
}
function navio(b) {
  b.cx(0.34, 0.14, 1.1, 'azulEsc', 0, 0, 0, 0.06);
  b.add(coneG(0.17, 0.3, 4), 'azulEsc', 0, 0.07, 0.65, Math.PI / 4, 1, 0.82, 1, Math.PI / 2);
  b.cx(0.28, 0.24, 0.18, 'branco', 0, 0.14, -0.4, 0.03);
  [['laranja', -0.07, 0.05], ['azul', 0.07, 0.05], ['branco', -0.07, 0.3], ['cinzaMed', 0.07, 0.3]].forEach(([c, x, z]) => b.cx(0.13, 0.12, 0.22, c, x, 0.14, z, 0.015));
}
function aviao(b) {
  b.add(capG(0.07, 0.62), 'branco', 0, 0, 0, 0, 1, 1, 1, Math.PI / 2);
  b.cx(0.95, 0.025, 0.2, 'branco', 0, -0.02, 0.02, 0.01);
  b.cx(0.34, 0.025, 0.1, 'branco', 0, 0, -0.34, 0.01);
  b.cx(0.025, 0.17, 0.13, 'azulEsc', 0, 0, -0.36, 0.01);
}
function caminhaoMini(b) {
  b.cx(0.2, 0.17, 0.17, 'branco', 0, 0.02, 0.3, 0.04);
  b.cx(0.21, 0.21, 0.5, 'cinza', 0, 0.02, -0.06, 0.03);
  b.cx(0.2, 0.04, 0.72, 'grafite', 0, 0, 0.06, 0.01);
}

// ---------------------------------------------------------------- a cena dos dois níveis
export function criarRede({ dados, lg }) {
  const { LOCAIS, ROTAS, CORES } = dados;
  const BASE = materiaisBase();
  BASE.terra = std('#FBFCFD', 0.8);
  BASE.terraBr = std('#5D7186', 0.75);
  BASE.vizinho = std('#F4F7F9', 0.85);
  BASE.brasil = std('#F7F9FA', 0.86);
  const en = lg === 'en';
  const corStatus = st => (st === 'ok' || st === 'atencao' || st === 'critico' ? CORES[st] : '#AEB9C4');
  const locais = new Map(), rotas = new Map();
  const animadores = [];
  const dm = new THREE.Object3D();

  // um grupo por peça, com materiais próprios (para apagar e acender um local sem mexer nos outros)
  function peca(montar, sombra = true) {
    const g = new THREE.Group(), b = new Montador(), mats = {};
    montar(b);
    const proxy = new Proxy(mats, { get: (c, k) => { if (!(k in c)) { if (!BASE[k]) return undefined; c[k] = BASE[k].clone(); } return c[k]; } });
    b.fechar(g, proxy, { sombra });
    g.userData.mats = Object.values(mats);
    g.userData.mats.forEach(m => { m.userData.base = { t: m.transparent, o: m.opacity, d: m.depthWrite }; });
    return g;
  }
  // anel de status no chão, embaixo de cada local
  const geoAnel = new THREE.RingGeometry(0.82, 1, 40); geoAnel.rotateX(-Math.PI / 2);
  const geoDisco = new THREE.CircleGeometry(1, 40); geoDisco.rotateX(-Math.PI / 2);
  function anel(r, y) {
    const mat = new THREE.MeshBasicMaterial({ color: '#AEB9C4', transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false });
    const m = new THREE.Mesh(geoAnel, mat); m.scale.setScalar(r); m.position.y = y; m.renderOrder = 2;
    const halo = new THREE.Mesh(geoDisco, new THREE.MeshBasicMaterial({ color: '#AEB9C4', transparent: true, opacity: 0.16, toneMapped: false, depthWrite: false }));
    halo.scale.setScalar(r * 1.02); halo.position.y = y - 0.005; halo.renderOrder = 1;
    return { anel: m, halo };
  }
  function novoLocal(id, nivel, tipo, grupoNivel, pos, montar, opc) {
    const e = opc.escala || 1, alto = (opc.alto || 1.4) * e;
    const g = new THREE.Group(); g.position.copy(pos); g.scale.setScalar(e); grupoNivel.add(g);
    const corpo = peca(montar); corpo.rotation.y = opc.ry || 0; g.add(corpo);
    const { anel: a, halo } = anel(opc.raio, opc.yAnel || 0.02); g.add(halo, a);
    const L = { id, nivel, tipo, grupo: g, corpo, anelMesh: a, halo, raio0: opc.raio, raio: opc.raio * e, pos: pos.clone(), status: 'neutro', apagado: false,
      ancora: pos.clone().add(new THREE.Vector3(0, alto, 0)), centro: pos.clone().add(new THREE.Vector3(0, alto * 0.42, 0)) };
    locais.set(id, L);
    return L;
  }

  // ================================================================ MUNDO
  const mundo = new THREE.Group(); mundo.name = 'mundo';
  {
    const W = 128, D = 50;
    const base = new Montador();
    base.add(placaG(W, D, 1.4, 2.6), 'lateral', 0, -1.4, 0);
    base.fechar(mundo, BASE, { sombra: false }).forEach(m => { m.receiveShadow = true; });
    const mar = new THREE.Mesh(new THREE.PlaneGeometry(W - 3, D - 3), new THREE.MeshStandardMaterial({ roughness: 0.92, map: texMar(2048, 800, {
      lon0: -(W - 3) / 2 / KM, lon1: (W - 3) / 2 / KM, lat0: 10 - (D - 3) / 2 / KM, lat1: 10 + (D - 3) / 2 / KM, passo: 30,
      nomes: [[en ? 'ATLANTIC OCEAN' : 'OCEANO ATLÂNTICO', -30, 22, 30], [en ? 'PACIFIC OCEAN' : 'OCEANO PACÍFICO', -135, 5, 30], [en ? 'INDIAN OCEAN' : 'OCEANO ÍNDICO', 78, -22, 30], [en ? 'PACIFIC OCEAN' : 'OCEANO PACÍFICO', 165, 12, 26]]
    }) }));
    mar.rotation.x = -Math.PI / 2; mar.position.y = 0.002; mar.receiveShadow = true; mundo.add(mar);
    // terra em pontos (o Brasil, mais alto e escuro)
    const pts = [], ptsBr = [], passo = 1.55;
    for (let lat = -55, r = 0; lat <= 76; lat += passo * 0.88, r++) {
      for (let lon = -180 + (r % 2) * passo / 2; lon < 180; lon += passo) {
        if (!eTerra(lon, lat)) continue;
        (dentro(lon, lat, BRASIL) ? ptsBr : pts).push([lon, lat]);
      }
    }
    const geoP = new THREE.CylinderGeometry(0.19, 0.19, 1, 7); geoP.translate(0, 0.5, 0);
    [[pts, BASE.terra, TOPO_PONTO], [ptsBr, BASE.terraBr, TOPO_PONTO * 1.8]].forEach(([lista, mat, h]) => {
      const im = new THREE.InstancedMesh(geoP, mat, lista.length);
      lista.forEach(([lon, lat], i) => { dm.position.copy(pMundo(lon, lat)); dm.scale.set(1, h, 1); dm.rotation.set(0, 0, 0); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); });
      im.receiveShadow = true; mundo.add(im);
    });
    // fábricas do grupo
    LOCAIS.filter(l => l.tipo === 'fabrica-exterior').forEach(l => novoLocal(l.id, 'mundo', l.tipo, mundo, pMundo(l.lon, l.lat, TOPO_PONTO), b => { b.cil(1.05, 1.05, 0.08, 'branco', 0, 0, 0, 32); b.em(0, 0.08, 0, 0, () => fabricaMini(b, 1.3, 0.9)); }, { raio: 1.35, alto: 2.2, yAnel: 0.03, escala: 1.9 }));
    // a porta de entrada do Brasil
    const sp = pMundo(-46.6, -23.5, TOPO_PONTO * 1.8);
    const hub = novoLocal('hub-brasil', 'mundo', 'hub', mundo, sp, b => {
      b.cil(0.06, 0.06, 1.7, 'grafite', 0, 0, 0, 10);
      b.add(esfG(0.36, 20, 14), 'laranja', 0, 2.0, 0);
      b.add(coneG(0.32, 0.6, 20), 'laranja', 0, 1.6, 0, 0, 1, 1, 1, Math.PI);
    }, { raio: 1.6, alto: 2.9, yAnel: 0.03, escala: 1.6 });
    hub.fixo = '#F08A24';
  }

  // ================================================================ BRASIL
  const brasil = new THREE.Group(); brasil.name = 'brasil';
  const LON0 = -82, LON1 = -27, LAT0 = -40, LAT1 = 9;
  {
    const c0 = pBrasil(LON0, LAT1), c1 = pBrasil(LON1, LAT0), W = c1.x - c0.x, D = c1.z - c0.z, cx = (c0.x + c1.x) / 2, cz = (c0.z + c1.z) / 2;
    const base = new Montador();
    base.add(placaG(W, D, 1.4, 3), 'lateral', cx, -1.4, cz);
    base.fechar(brasil, BASE, { sombra: false }).forEach(m => { m.receiveShadow = true; });
    const ins = 2.4;
    const mar = new THREE.Mesh(new THREE.PlaneGeometry(W - ins, D - ins), new THREE.MeshStandardMaterial({ roughness: 0.92, map: texMar(1600, 1460, {
      lon0: LON0 + ins / 2 / KBX, lon1: LON1 - ins / 2 / KBX, lat0: LAT0 + ins / 2 / KBZ, lat1: LAT1 - ins / 2 / KBZ, passo: 5,
      nomes: [[en ? 'ATLANTIC OCEAN' : 'OCEANO ATLÂNTICO', -32.5, -22, 40], [en ? 'PACIFIC' : 'PACÍFICO', -78.5, -21, 34]]
    }) }));
    mar.rotation.x = -Math.PI / 2; mar.position.set(cx, 0.002, cz); mar.receiveShadow = true; brasil.add(mar);
    // vizinhos da América do Sul, em pontos
    const viz = [], passo = 0.55;
    for (let lat = LAT0 + 1.2, r = 0; lat <= LAT1 - 1; lat += passo * 0.88, r++) {
      for (let lon = LON0 + 1.4 + (r % 2) * passo / 2; lon < LON1 - 1; lon += passo) if (eTerra(lon, lat) && !dentro(lon, lat, BRASIL)) viz.push([lon, lat]);
    }
    const geoV = new THREE.CylinderGeometry(0.27, 0.27, 0.3, 7); geoV.translate(0, 0.15, 0);
    const im = new THREE.InstancedMesh(geoV, BASE.vizinho, viz.length);
    viz.forEach(([lon, lat], i) => { dm.position.copy(pBrasil(lon, lat)); dm.scale.set(1, 1, 1); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); });
    im.receiveShadow = true; brasil.add(im);
    // o Brasil em relevo, com borda chanfrada
    const forma = new THREE.Shape(BRASIL.map(([lon, lat]) => { const p = pBrasil(lon, lat); return new THREE.Vector2(p.x, -p.z); }));
    const bev = 0.14;
    const geoBr = new THREE.ExtrudeGeometry(forma, { depth: TOPO_BR - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 1 });
    geoBr.rotateX(-Math.PI / 2); geoBr.translate(0, bev, 0);
    const mBr = new THREE.Mesh(geoBr, BASE.brasil); mBr.castShadow = true; mBr.receiveShadow = true; brasil.add(mBr);
    // o rio Amazonas
    const rio = new THREE.CatmullRomCurve3(AMAZONAS.map(([lon, lat]) => pBrasil(lon, lat, TOPO_BR + 0.02)));
    const mRio = new THREE.Mesh(new THREE.TubeGeometry(rio, 60, 0.16, 6, false), std('#9FC2DD', 0.6));
    mRio.scale.y = 0.25; mRio.position.y = TOPO_BR * 0.75; brasil.add(mRio);

    // locais: posição real e um pequeno afastamento entre os que ficam na mesma cidade
    const RAIO = { 'cd-nacional': 1.15, 'cd-regional': 0.9, fabrica: 1.05, porto: 0.85, aeroporto: 0.85, hospital: 0.6, distribuidor: 0.55, rede: 0.55 };
    const PESO = { 'cd-nacional': 4, 'cd-regional': 3, fabrica: 4, porto: 2, aeroporto: 2, hospital: 1, distribuidor: 1, rede: 1 };
    const EB = 1.6; // os marcadores do Brasil ficam maiores que o real para ler de longe
    const br = LOCAIS.filter(l => l.pais === 'BR').map(l => { const p = pBrasil(l.lon, l.lat); return { l, x0: p.x, z0: p.z, x: p.x, z: p.z, r: RAIO[l.tipo], w: PESO[l.tipo] }; });
    for (let it = 0; it < 160; it++) {
      for (let i = 0; i < br.length; i++) for (let j = i + 1; j < br.length; j++) {
        const a = br[i], b = br[j]; let dx = b.x - a.x, dz = b.z - a.z; let d = Math.hypot(dx, dz);
        const min = (a.r + b.r) * 1.12 * EB;
        if (d >= min) continue;
        if (d < 1e-4) { dx = Math.cos(i * 2.4 + j); dz = Math.sin(i * 2.4 + j); d = 1; }
        const em = (min - d) / d, wa = b.w / (a.w + b.w), wb = a.w / (a.w + b.w);
        a.x -= dx * em * wa; a.z -= dz * em * wa; b.x += dx * em * wb; b.z += dz * em * wb;
      }
      br.forEach(p => { p.x += (p.x0 - p.x) * 0.015; p.z += (p.z0 - p.z) * 0.015; });
    }
    const kitsDe = id => Math.max(1, Math.min(5, Math.round(((dados.consignadoValor || {})[id] || 0) / 160000)));
    br.forEach(({ l, x, z, r }) => {
      const pos = new THREE.Vector3(x, TOPO_BR, z);
      const fora = !dentro(...[(x / KBX) - 53, -(z / KBZ) - 14.5], BRASIL); // se o afastamento jogou o local no mar, ganha um píer
      const montar = {
        'cd-nacional': b => galpao(b, 1.7, 1.1, 0.7, 3), 'cd-regional': b => galpao(b, 1.25, 0.82, 0.55, 2), fabrica: b => fabricaMini(b, 1.4, 0.95),
        porto: b => guindaste(b), aeroporto: b => aeroportoMini(b), hospital: b => hospitalMini(b, kitsDe(l.id)), distribuidor: b => distribuidorMini(b), rede: b => redeMini(b)
      }[l.tipo];
      const L = novoLocal(l.id, 'brasil', l.tipo, brasil, pos, b => {
        if (fora || l.tipo === 'porto') b.cil(r * 0.95, r * 0.95, TOPO_BR / EB, 'concreto', 0, -TOPO_BR / EB, 0, 28);
        b.cil(r * 0.9, r * 0.9, 0.06, 'branco', 0, 0, 0, 28);
        b.em(0, 0.06, 0, 0, () => montar(b));
      }, { raio: r * 1.1, alto: { 'cd-nacional': 1.5, 'cd-regional': 1.3, fabrica: 1.75, porto: 1.5, aeroporto: 1.4, hospital: 1.15, distribuidor: 0.95, rede: 0.95 }[l.tipo], yAnel: 0.02, ry: l.tipo === 'porto' ? -0.6 : 0, escala: EB });
      if (l.tipo === 'fabrica') L.fixo = '#F08A24';
    });
  }

  // ================================================================ rotas
  const texRota = texTraco();
  function rota(r, nivel, grupo, curva, opc) {
    const g = new THREE.Group(); grupo.add(g);
    const comp = curva.getLength();
    const trilhoMat = new THREE.MeshBasicMaterial({ color: '#AEB9C4', transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false });
    const trilho = new THREE.Mesh(new THREE.TubeGeometry(curva, Math.max(40, Math.round(comp * 2)), opc.raio, 6, false), trilhoMat); trilho.renderOrder = 3;
    const t = texRota.clone(); t.needsUpdate = true; t.repeat.set(Math.max(3, Math.round(comp / (opc.passoTraco || 3))), 1);
    const tracoMat = new THREE.MeshBasicMaterial({ color: '#AEB9C4', map: t, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
    const traco = new THREE.Mesh(new THREE.TubeGeometry(curva, Math.max(40, Math.round(comp * 2)), opc.raio * 1.3, 6, false), tracoMat); traco.renderOrder = 4;
    g.add(trilho, traco);
    const carros = [];
    for (let i = 0; i < opc.carros; i++) { const c = peca(opc.peca); c.scale.setScalar(opc.escala); c.userData.u = i / opc.carros; g.add(c); carros.push(c); }
    const R = { id: r.id, nivel, modal: r.modal, grupo: g, curva, trilhoMat, tracoMat, tex: t, carros, comp, vel: opc.vel, status: 'neutro', apagado: false, ativa: r.ativa, hover: false, sel: false,
      ancora: curva.getPointAt(0.5).add(new THREE.Vector3(0, opc.alturaRotulo || 0.6, 0)), pts: curva.getSpacedPoints(48) };
    g.visible = r.ativa;
    rotas.set(r.id, R);
    return R;
  }
  const posLocal = id => locais.get(id).pos;
  const arco = (a, b, alt) => { const m = a.clone().lerp(b, 0.5); m.y = Math.max(a.y, b.y) + alt; return new THREE.QuadraticBezierCurve3(a.clone(), m, b.clone()); };
  ROTAS.forEach(r => {
    const de = LOCAIS.find(l => l.id === r.de), para = LOCAIS.find(l => l.id === r.para);
    if (de.tipo === 'fabrica-exterior') {
      const a = pMundo(de.lon, de.lat, 0.55), b = pMundo(para.lon, para.lat, 0.55);
      if (r.modal === 'navio') {
        const curva = new THREE.CatmullRomCurve3(PASSAGEM[r.id].map(([lon, lat]) => pMundo(lon, lat, 0.32)), false, 'centripetal');
        curva.points[0].copy(a).setY(0.32); curva.points[curva.points.length - 1].copy(b).setY(0.32);
        rota(r, 'mundo', mundo, curva, { raio: 0.12, carros: r.id === 'r-as-mar' ? 3 : 2, peca: navio, escala: 2.3, vel: 2.6, alturaRotulo: 0.8, passoTraco: 3.5 });
      } else {
        const curva = arco(a, b, Math.min(16, Math.max(6, a.distanceTo(b) * 0.24)));
        rota(r, 'mundo', mundo, curva, { raio: 0.1, carros: 1, peca: aviao, escala: 2.8, vel: 7, alturaRotulo: 0.8, passoTraco: 4 });
      }
      return;
    }
    const a = posLocal(r.de).clone().setY(TOPO_BR + 0.12), b = posLocal(r.para).clone().setY(TOPO_BR + 0.12);
    if (r.modal === 'cabotagem') {
      const ps = PASSAGEM[r.id].map(([lon, lat]) => pBrasil(lon, lat, dentro(lon, lat, BRASIL) ? TOPO_BR + 0.12 : 0.3));
      ps[0].copy(a).setY(0.3); ps[ps.length - 1].copy(b);
      rota(r, 'brasil', brasil, new THREE.CatmullRomCurve3(ps, false, 'centripetal'), { raio: 0.16, carros: r.ativa ? 2 : 1, peca: navio, escala: 1.5, vel: 2.2, alturaRotulo: 0.7, passoTraco: 2.5 });
    } else if (r.modal === 'aviao') {
      rota(r, 'brasil', brasil, arco(a, b, Math.max(5, a.distanceTo(b) * 0.22)), { raio: 0.13, carros: 1, peca: aviao, escala: 2, vel: 6, alturaRotulo: 0.8 });
    } else {
      // caminhão: estrada levemente curva sobre o mapa
      const m = a.clone().lerp(b, 0.5), dir = b.clone().sub(a), nrm = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(dir.length() * 0.07);
      m.add(nrm); m.y = TOPO_BR + 0.12 + Math.min(0.6, dir.length() * 0.02);
      const n = dir.length() > 6 ? Math.min(3, Math.round(r.freteMes / 90000) + 1) : 1;
      rota(r, 'brasil', brasil, new THREE.CatmullRomCurve3([a, m, b]), { raio: 0.15, carros: r.ativa ? n : 1, peca: caminhaoMini, escala: 1.9, vel: 2.4, alturaRotulo: 0.5, passoTraco: 2 });
    }
  });
  const vA = new THREE.Vector3();
  animadores.push((dt, t) => {
    rotas.forEach(R => {
      if (!R.grupo.visible || !R.grupo.parent.visible) return;
      R.tex.offset.x -= dt * (R.modal === 'aviao' ? 0.9 : 0.55);
      R.carros.forEach(c => {
        if (!c.visible) return;
        const u0 = (c.userData.u + dt * R.vel / R.comp) % 1;
        c.userData.u = Number.isFinite(u0) ? (u0 + 1) % 1 : 0;
        const u = c.userData.u;
        R.curva.getPointAt(u, c.position);
        R.curva.getPointAt(Math.min(1, u + 0.004), vA);
        if (vA.distanceToSquared(c.position) > 1e-8) c.lookAt(vA);
        // aparece e some suave nas pontas
        c.scale.setScalar(c.userData.escala * Math.min(1, u * 14, (1 - u) * 14));
      });
    });
  });
  rotas.forEach(R => R.carros.forEach(c => { c.userData.escala = c.scale.x; }));

  // ================================================================ status, BU, destaque e seleção
  function corLocal(L) {
    const c = L.fixo && L.status === 'neutro' ? L.fixo : corStatus(L.status);
    L.anelMesh.material.color.set(c); L.halo.material.color.set(c);
    const op = L.apagado ? 0.25 : 1;
    L.anelMesh.material.opacity = 0.95 * op; L.halo.material.opacity = (L.status === 'neutro' && !L.fixo ? 0.08 : 0.2) * op;
    L.corpo.userData.mats.forEach(m => {
      const b = m.userData.base, t = b.t || L.apagado;
      if (m.transparent !== t) { m.transparent = t; m.needsUpdate = true; }
      m.opacity = b.o * (L.apagado ? 0.3 : 1); m.depthWrite = b.d && !L.apagado;
    });
  }
  function corRota(R) {
    const c = R.cor || corStatus(R.status), forte = R.hover || R.sel;
    R.trilhoMat.color.set(c); R.tracoMat.color.set(c);
    R.trilhoMat.opacity = R.apagado ? 0.06 : forte ? 0.75 : 0.32;
    R.tracoMat.opacity = R.apagado ? 0.12 : 0.95;
    R.carros.forEach(cr => { cr.visible = !R.apagado; });
  }
  function pintarLocal(id, status) { const L = locais.get(id); if (!L) return; L.status = status || 'neutro'; corLocal(L); }
  function apagarLocal(id, sim) { const L = locais.get(id); if (!L) return; L.apagado = !!sim; corLocal(L); }
  function pintarRota(id, status, mostrar, cor) { const R = rotas.get(id); if (!R) return; R.status = status || 'neutro'; R.cor = cor || null; R.base = mostrar == null ? R.ativa : mostrar; R.grupo.visible = R.base && !R.escondido; corRota(R); if (R.bandeira) R.bandeira.visible = bandeirasOn && R.grupo.visible; }
  // bandeira do Incoterm: o ponto da viagem em que o risco passa do vendedor para o comprador
  let bandeirasOn = false;
  ROTAS.filter(r => r.incoterm && dados.INCOTERMS).forEach(r => {
    const R = rotas.get(r.id); if (!R) return;
    const I = dados.INCOTERMS[r.incoterm], p = R.curva.getPointAt(dados.U_PARADA[I.risco]);
    const b = new THREE.Group();
    const preto = new THREE.MeshBasicMaterial({ color: '#0F172A', toneMapped: false });
    const mastro = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 8), preto); mastro.position.y = 1.3;
    const pano = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.85), new THREE.MeshBasicMaterial({ color: dados.CORES_INCOTERM[I.grupo], side: THREE.DoubleSide, toneMapped: false }));
    pano.position.set(0.72, 2.15, 0);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 16), preto);
    b.add(mastro, pano, base); b.position.copy(p); b.visible = false; b.renderOrder = 6;
    b.userData.mats = [preto, pano.material];
    R.grupo.parent.add(b); R.bandeira = b;
  });
  function bandeiras(on) { bandeirasOn = !!on; rotas.forEach(R => { if (R.bandeira) R.bandeira.visible = bandeirasOn && R.grupo.visible; }); }
  function apagarRota(id, sim) { const R = rotas.get(id); if (!R) return; R.apagado = !!sim; corRota(R); }
  // filtro: o que não entra sai do mapa (some, em vez de ficar cinza)
  function esconderLocal(id, sim) { const L = locais.get(id); if (!L) return; L.escondido = !!sim; L.grupo.visible = !sim; }
  function esconderRota(id, sim) {
    const R = rotas.get(id); if (!R) return;
    R.escondido = !!sim; R.grupo.visible = (R.base == null ? R.ativa : R.base) && !sim;
    if (R.bandeira) R.bandeira.visible = bandeirasOn && R.grupo.visible;
  }
  let hover = null;
  function destacar(tipo, id, ligado) {
    if (tipo === 'rota') { const R = rotas.get(id); if (R) { R.hover = ligado; corRota(R); } return; }
    const L = locais.get(id); if (!L) return;
    L.corpo.userData.mats.forEach(m => { if (m.emissive) { m.emissive.set(ligado ? '#4F8FF7' : '#000000'); m.emissiveIntensity = ligado ? 0.22 : 0; } });
    hover = ligado ? L : hover === L ? null : hover;
  }
  // marcador de seleção: anel azul que pulsa no local, ou a rota inteira acesa
  const selAnel = new THREE.Mesh(geoAnel, new THREE.MeshBasicMaterial({ color: CORES.selecao, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }));
  selAnel.renderOrder = 5; selAnel.visible = false;
  let sel = null;
  function marcar(tipo, id) {
    rotas.forEach(R => { if (R.sel) { R.sel = false; corRota(R); } });
    sel = null; selAnel.visible = false;
    if (!id) return;
    if (tipo === 'rota') { const R = rotas.get(id); if (R) { R.sel = true; corRota(R); } return; }
    const L = locais.get(id); if (!L) return;
    sel = L; L.grupo.add(selAnel); selAnel.position.set(0, 0.04, 0); selAnel.visible = true;
  }
  animadores.push((dt, t) => {
    if (sel) { const k = (t * 0.9) % 1; selAnel.scale.setScalar(sel.raio0 * (1.15 + k * 0.9)); selAnel.material.opacity = 0.85 * (1 - k); }
    locais.forEach(L => {
      if (!L.grupo.parent.visible) return;
      const alvo = L === hover || L === sel ? 1.12 : 1;
      L.corpo.scale.setScalar(L.corpo.scale.x + (alvo - L.corpo.scale.x) * Math.min(1, dt * 10));
      if (L.status === 'critico' && !L.apagado) L.halo.scale.setScalar(L.raio0 * (1.02 + 0.3 * (0.5 + 0.5 * Math.sin(t * 3.2))));
    });
  });
  locais.forEach(corLocal); rotas.forEach(corRota);

  // colunas dos estados: uma por UF, a altura é a demanda do mês e a cor é a leitura escolhida
  const colunas = new Map();
  const geoCol = new THREE.CylinderGeometry(0.5, 0.5, 1, 6); geoCol.translate(0, 0.5, 0);
  (dados.UFS || []).forEach(u => {
    const mat = new THREE.MeshStandardMaterial({ color: '#AEB9C4', roughness: 0.5, metalness: 0.05, emissive: '#000000' });
    const m = new THREE.Mesh(geoCol, mat);
    m.position.copy(pBrasil(u.lon, u.lat, TOPO_BR + 0.02)); m.scale.set(1, 0.05, 1); m.castShadow = true; m.visible = false;
    brasil.add(m);
    colunas.set(u.uf, { uf: u.uf, mesh: m, alvo: 0.05, centro: m.position.clone(), ancora: m.position.clone().setY(TOPO_BR + 0.6) });
  });
  function pintarColunas(valores, on) {
    colunas.forEach((c, k) => {
      c.mesh.visible = !!on;
      const v = valores && valores[k];
      if (v) { c.alvo = Math.max(0.05, v.h); c.mesh.material.color.set(v.cor); }
    });
  }
  function destacarColuna(uf, ligado) { const c = colunas.get(uf); if (c) { c.mesh.material.emissive.set(ligado ? '#4F8FF7' : '#000000'); c.mesh.material.emissiveIntensity = ligado ? 0.35 : 0; } }
  animadores.push(dt => colunas.forEach(c => {
    if (!c.mesh.visible) return;
    const y = c.mesh.scale.y + (c.alvo - c.mesh.scale.y) * Math.min(1, dt * 6);
    c.mesh.scale.y = y; c.ancora.y = c.centro.y + y + 0.45;
  }));

  const caixaDe = g => { g.updateMatrixWorld(true); return new THREE.Box3().setFromObject(g); };
  return {
    mundo: { grupo: mundo, entrada: locais.get('hub-brasil').pos.clone() },
    brasil: { grupo: brasil, entrada: locais.get('fabrica-anapolis').pos.clone(), caixa: caixaDe(brasil) },
    locais, rotas, pBrasil, pMundo, TOPO_BR,
    pintarLocal, apagarLocal, pintarRota, apagarRota, esconderLocal, esconderRota, destacar, marcar, bandeiras, colunas, pintarColunas, destacarColuna,
    anim(dt, t) { animadores.forEach(f => f(dt, t)); }
  };
}
