/* ==========================================================================
   Star Count: a little game for the wait after ordering (Mercury Fest only).

   A picture made of confetti stars shows for 10 seconds; the customer guesses
   how many stars were in it, then sees where their guess landed on a curve
   of everyone else's guesses for that picture (Krillion-style).

   - Opened from the "Play Star Count" button on the order confirmation:
       StarGame.open({ number: '4271' })
   - Each guess is sent to the event script (POST action:'guess'), which
     saves it in the Star-Game tab and answers with every guess so far for
     that picture. A device only sends its first guess for each picture.
   - Until a picture has a few guesses (or if the sheet can't be reached),
     the curve is a stand-in centred on the answer, and says so.
   - The star layouts are worked out ahead of time (star-game-pack.py, next
     to this file), so everyone sees the same picture and the same count.
     The counts must match GAME_ANSWERS in mercuryfest-code.gs.
     To change or add a picture: edit star-game-pack.py (needs Python with
     numpy, scipy, shapely), run it, and paste its output into SHAPES below.
   ========================================================================== */
(function () {
  'use strict';

  var LOOK_SECONDS = 10;
  var MIN_OTHERS = 8;          // fewer guesses than this -> stand-in curve
  var PLAYED_KEY = 'mf_star_game_played_v1';
  var STAR_PATH = 'M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77 5.82 21l1.18-6.88-5-4.87 7.1-1.01z';

  // [x, y, outer radius, rotation, colour index] in a 200 x 200 box.
  var SHAPES = {
    apple: { label: "an apple", colors: ["#E8734A", "#A9744F", "#6FA96B"],
      stars: [[99.8,126.2,4.43,-13,0],[138.2,111.8,9.65,-19,0],[61.8,111.2,8.6,-30,0],[71.8,147.2,15.86,-16,0],[126.8,148.2,12.61,-4,0],[91.8,94.8,7.25,-15,0],[120.2,87.2,6.86,24,0],[99.8,162.8,10.39,-12,0],[67.8,85.2,4.3,12,0],[152.2,134.8,5.32,31,0],[45.8,131.8,6.22,23,0],[113.2,109.2,13.0,6,0],[143.2,87.8,6.41,-18,0],[49.2,92.8,6.64,5,0],[160.8,116.2,11.1,4,0],[83.8,114.8,9.14,14,0],[39.8,111.8,6.32,1,0],[148.8,153.2,4.04,24,0],[83.2,77.2,5.96,-31,0],[105.2,142.8,6.7,-16,0],[48.2,150.2,5.58,13,0],[119.8,168.8,11.77,-35,0],[80.2,169.2,11.43,-10,0],[103.2,80.2,6.16,-3,0],[125.8,126.8,11.37,-4,0],[158.2,96.2,12.8,-10,0],[75.2,98.8,10.6,-26,0],[138.8,164.2,9.72,-2,0],[132.2,75.8,4.86,-29,0],[61.2,128.8,7.11,16,0],[57.8,162.8,7.34,-2,0],[86.2,131.8,6.99,-1,0],[55.2,79.2,9.94,21,0],[131.8,96.8,7.12,-25,0],[132.2,42.8,5.47,-1,2],[115.8,73.2,8.5,-17,0],[91.8,148.2,5.88,-13,0],[33.2,124.8,6.09,-24,0],[165.2,132.2,8.05,-33,0],[139.2,136.2,6.5,30,0],[70.2,72.8,7.06,28,0],[106.8,93.2,4.58,12,0],[159.2,145.8,5.21,-26,0],[36.8,98.2,4.81,17,0],[120.8,48.8,9.46,34,2],[96.8,107.2,5.34,20,0],[38.2,142.2,5.39,-2,0],[74.2,125.8,4.91,-12,0],[50.2,119.8,6.54,-31,0],[146.8,123.8,4.78,20,0],[105.2,176.8,5.9,-5,0],[110.8,130.8,7.66,14,0],[55.2,140.2,6.04,-29,0],[111.8,153.8,5.73,-31,0],[93.2,176.8,4.0,-3,0],[60.8,97.8,4.12,8,0],[143.8,75.8,7.73,17,0],[49.8,105.2,5.25,33,0],[142.2,37.2,4.39,-23,2],[94.2,73.2,7.08,29,0],[66.2,171.8,4.53,5,0],[143.8,99.8,4.6,-4,0],[29.2,114.8,5.58,-12,0],[147.2,143.8,4.38,-25,0],[96.8,135.8,5.45,-12,0],[39.2,88.2,5.6,16,0],[132.8,85.8,5.44,19,0],[77.2,85.8,6.11,34,0],[95.8,117.2,4.48,-7,0],[46.2,160.2,5.53,-7,0],[91.2,83.8,4.95,7,0],[152.2,161.8,5.46,26,0],[31.8,134.8,5.29,-35,0],[153.8,80.2,4.26,-18,0],[140.2,150.2,4.26,-35,0],[30.8,105.2,4.34,12,0],[170.8,108.8,4.03,-1,0],[79.8,68.2,4.99,-7,0],[171.8,121.8,4.71,3,0],[158.8,155.2,4.45,-22,0],[39.2,152.2,4.81,-2,0],[127.2,68.2,5.4,21,0],[67.2,120.8,4.16,-3,0],[116.8,140.2,4.09,-14,0],[120.8,98.8,4.17,-32,0],[75.8,133.8,4.19,2,0],[99.8,34.8,5.96,5,1],[99.8,43.2,4.1,-3,1],[99.8,51.8,4.79,34,1],[99.8,60.8,6.05,-35,1],[113.8,180.2,4.35,23,0],[140.2,44.8,4.06,-10,2],[104.2,70.2,4.28,30,0],[43.2,79.8,4.01,-21,0],[170.8,99.8,4.33,-3,0],[57.8,172.2,4.07,6,0],[127.2,178.2,4.03,32,0],[134.8,34.2,4.29,34,2],[82.8,180.8,4.29,-20,0],[135.8,67.2,4.22,-13,0],[163.2,85.2,4.22,-7,0],[168.8,142.2,4.0,-16,0],[138.8,174.8,4.0,7,0],[30.8,92.8,4.09,-28,0]] },
    cat: { label: "a kitty", colors: ["#F0A04B"],
      stars: [[99.8,119.8,7.72,-15,0],[129.8,95.8,14.28,-35,0],[70.2,95.2,16.57,-15,0],[132.8,135.8,4.14,-13,0],[67.2,136.2,6.94,-31,0],[104.8,151.8,6.2,2,0],[100.8,83.2,7.35,-36,0],[149.8,118.2,14.92,8,0],[49.8,117.8,8.92,5,0],[81.2,156.8,4.96,-27,0],[140.8,70.2,5.05,-20,0],[59.2,69.2,7.3,22,0],[126.8,155.8,8.14,16,0],[121.2,119.8,11.9,4,0],[88.8,138.2,15.79,11,0],[149.2,141.8,10.25,-22,0],[48.2,138.2,8.57,16,0],[107.2,101.8,8.33,-26,0],[75.2,118.8,12.78,3,0],[63.8,154.8,6.43,-12,0],[118.2,76.8,5.35,26,0],[83.8,76.2,4.55,-30,0],[148.8,85.2,5.6,18,0],[117.2,139.8,10.77,7,0],[95.8,166.2,8.06,21,0],[47.8,99.2,9.89,28,0],[89.8,105.2,7.63,17,0],[145.2,55.2,8.69,-35,0],[113.2,166.2,4.37,6,0],[54.2,53.8,4.9,23,0],[50.2,82.2,4.69,10,0],[154.2,98.8,7.34,32,0],[141.8,156.2,7.69,26,0],[95.2,70.2,6.04,34,0],[88.8,90.8,5.53,-27,0],[71.2,76.2,6.74,-29,0],[38.2,126.8,6.57,35,0],[130.8,78.2,7.75,35,0],[72.2,165.2,4.03,-3,0],[113.2,88.8,6.84,-4,0],[108.2,69.8,8.75,19,0],[51.2,152.2,4.18,32,0],[152.2,73.8,8.36,24,0],[82.8,169.2,7.2,-4,0],[38.2,110.2,6.22,35,0],[161.8,130.2,4.26,5,0],[130.8,64.8,4.81,-2,0],[104.8,131.8,4.12,22,0],[60.8,125.8,5.67,-30,0],[58.8,108.2,4.86,-23,0],[72.8,147.2,4.09,-1,0],[123.8,168.2,6.32,-9,0],[48.8,63.2,6.83,-6,0],[135.2,145.8,4.44,-5,0],[162.2,107.8,5.73,18,0],[134.8,124.8,4.82,0,0],[63.8,58.2,5.5,33,0],[58.8,144.8,4.01,22,0],[114.8,156.2,6.13,11,0],[60.2,82.2,4.62,2,0],[118.2,106.2,4.06,22,0],[50.8,44.2,6.05,-1,0],[71.2,65.2,4.22,33,0],[105.8,172.2,4.09,-3,0],[149.2,43.8,5.25,-4,0],[134.2,164.8,4.06,-17,0],[98.2,94.2,4.49,10,0],[139.8,106.8,4.01,15,0],[45.8,73.8,4.93,28,0],[144.2,94.2,4.14,-29,0],[165.8,121.8,4.68,0,0],[161.2,139.2,4.47,-26,0],[43.2,88.2,4.49,17,0],[90.2,155.2,4.05,-1,0],[105.8,161.8,4.39,17,0],[63.8,164.8,4.04,27,0],[79.2,68.8,4.26,-34,0],[122.8,68.8,4.88,30,0],[90.8,81.2,4.07,8,0],[55.2,159.8,4.71,-31,0],[152.8,152.8,4.32,-17,0],[37.8,137.8,4.68,28,0],[72.8,157.2,4.08,-3,0],[157.2,87.8,4.52,-16,0],[44.2,148.2,4.06,7,0],[55.2,88.8,4.11,-9,0],[86.8,66.8,4.24,-28,0],[127.8,143.8,4.16,-2,0],[106.2,141.8,4.18,15,0],[140.2,135.2,4.1,23,0],[101.2,109.2,4.0,35,0],[32.8,118.2,4.35,-21,0],[114.8,173.8,4.25,-35,0],[56.2,132.8,4.0,19,0],[134.2,55.2,4.39,17,0],[61.2,49.8,4.03,24,0],[155.2,61.8,4.04,8,0],[41.8,80.8,4.29,29,0],[91.2,175.8,4.29,32,0],[45.8,52.8,4.34,-23,0],[36.8,98.2,4.3,25,0],[151.2,35.8,4.01,-35,0],[48.2,34.8,4.24,33,0],[162.8,96.2,4.05,-32,0],[168.8,114.2,4.42,-25,0]] },
    mushroom: { label: "a mushroom", colors: ["#E8734A", "#F6E17E"],
      stars: [[98.2,68.8,14.11,11,0],[136.2,73.2,4.77,-9,0],[60.8,74.2,12.08,0,0],[99.8,123.8,4.93,25,1],[99.8,150.8,7.49,13,1],[158.2,82.8,11.28,23,0],[122.2,56.2,5.59,16,0],[37.8,85.2,10.18,-3,0],[118.8,85.2,4.8,-27,0],[76.8,54.8,16.26,11,0],[80.8,87.2,10.03,-2,0],[150.2,63.2,5.47,12,0],[106.2,48.2,11.86,34,0],[138.8,89.8,13.22,33,0],[101.8,90.2,4.44,34,0],[110.2,136.2,9.01,28,1],[89.2,136.2,8.49,28,1],[111.2,112.8,14.35,-22,1],[88.8,112.8,4.19,21,1],[42.8,66.8,11.05,11,0],[111.8,162.2,12.55,-8,1],[137.8,54.2,4.0,0,0],[88.8,162.8,7.21,8,1],[54.2,91.8,4.25,33,0],[118.2,70.8,5.6,25,0],[56.2,55.8,6.46,31,0],[171.2,93.2,9.2,21,0],[66.8,94.2,7.96,0,0],[162.2,67.2,5.43,-5,0],[85.2,149.8,4.23,-22,1],[91.2,43.8,6.39,-13,0],[78.8,72.8,4.58,2,0],[112.2,95.2,4.02,35,0],[84.8,123.2,4.23,14,1],[27.2,95.2,6.28,-35,0],[129.2,46.8,4.78,-23,0],[92.2,95.8,6.18,28,0],[131.8,63.2,6.53,23,0],[153.8,96.2,4.19,-1,0],[116.2,147.8,6.26,-19,1],[109.8,79.8,5.02,15,0],[93.8,83.8,4.04,12,0],[112.2,61.2,4.4,-19,0],[172.2,80.2,5.24,-32,0],[126.8,77.2,4.83,23,0],[146.8,73.2,4.13,26,0],[122.2,96.8,4.18,33,0],[98.8,168.8,5.54,15,1],[119.8,43.2,6.34,20,0],[96.8,107.2,5.6,-28,1],[147.2,52.8,6.22,27,0],[29.8,74.8,4.0,-13,0],[46.2,96.8,4.34,-3,0],[117.2,126.2,4.36,-16,1],[37.2,97.8,4.58,28,0],[82.2,106.2,6.98,32,1],[141.2,65.8,4.16,-24,0],[99.8,132.8,4.47,35,1],[158.2,58.8,5.31,-35,0],[24.2,86.2,4.23,1,0],[72.8,78.8,4.38,16,0],[170.2,71.8,4.11,18,0],[92.2,120.2,4.36,-14,1],[154.8,71.2,4.1,-16,0],[60.2,86.8,4.13,-10,0],[137.2,46.2,4.15,-14,0],[109.2,88.2,4.16,-15,0],[47.8,53.2,4.03,32,0],[56.8,98.8,4.18,6,0],[70.2,42.8,4.54,2,0],[80.2,116.8,4.35,-11,1],[80.2,156.8,4.22,-33,1],[128.8,100.2,4.29,-20,0],[145.8,100.2,4.29,-28,0],[79.8,129.2,4.37,-6,1],[79.8,143.8,4.29,-4,1],[30.8,66.8,4.07,14,0],[57.8,46.2,4.54,-14,0],[84.8,38.2,4.05,-11,0],[79.2,164.8,4.18,-22,1],[22.8,78.8,4.17,-34,0]] },
    matcha: { label: "a matcha cup", colors: ["#6FA96B", "#6FA96B"],
      stars: [[93.8,117.8,12.42,2,0],[112.2,145.8,4.08,-31,0],[75.8,145.8,10.81,24,0],[118.8,96.2,15.25,30,0],[69.2,95.8,6.69,12,0],[66.8,120.8,4.7,-7,0],[121.2,124.8,7.72,32,0],[91.8,89.2,11.81,-18,0],[96.2,155.8,10.62,13,0],[55.8,84.2,6.17,-7,0],[123.2,157.8,11.22,-15,0],[99.8,136.8,10.19,26,0],[57.2,107.2,4.2,-35,0],[60.8,134.8,11.49,5,0],[63.2,159.8,7.61,-17,0],[134.2,82.2,4.25,20,0],[127.8,139.8,10.19,19,0],[76.8,109.8,7.78,15,0],[131.2,112.2,4.89,20,0],[75.2,81.8,7.35,-15,0],[78.8,128.2,4.86,-10,0],[107.2,80.8,4.11,0,0],[110.8,113.8,6.26,8,0],[79.8,161.8,7.26,10,0],[100.2,102.8,4.55,-10,0],[52.8,96.8,7.85,32,0],[55.2,118.8,7.47,-32,0],[122.8,79.2,5.12,-24,0],[136.2,93.8,6.89,-27,0],[109.2,163.2,7.72,6,0],[107.8,125.2,5.68,-8,0],[114.2,135.2,5.45,-17,0],[133.8,122.8,6.28,-34,0],[57.2,148.8,5.45,12,0],[86.2,135.8,6.03,14,0],[80.8,98.2,4.18,31,0],[166.2,97.2,8.06,0,1],[166.8,126.2,4.27,11,1],[171.8,117.2,7.31,24,1],[157.2,131.8,4.47,32,1],[154.8,91.8,4.02,27,1],[64.2,77.2,5.07,-28,0],[88.2,104.8,4.59,35,0],[98.2,77.2,5.04,-17,0],[147.8,132.2,6.53,-18,1],[47.8,76.8,6.03,-25,0],[65.8,111.2,5.28,-7,0],[137.2,104.2,4.28,21,0],[140.8,76.2,5.65,-24,0],[65.8,86.2,4.24,-2,0],[114.2,76.2,4.12,-35,0],[104.2,89.8,4.03,32,0],[75.2,120.2,4.12,19,0],[170.2,107.8,4.38,-29,1],[84.2,75.2,4.45,-33,0],[93.2,166.8,4.15,15,0],[49.8,108.8,4.28,-20,0],[131.2,75.2,4.13,8,0],[136.2,131.8,4.35,-3,0],[55.8,166.8,4.83,-29,0],[142.2,84.8,4.29,-2,0],[70.8,168.2,4.09,23,0],[45.8,87.8,4.09,34,0],[139.2,113.2,4.11,-36,0],[53.8,156.2,4.05,32,0],[56.2,73.2,4.64,20,0],[106.2,73.2,4.18,-14,0],[147.8,95.8,4.42,26,1],[134.8,159.2,4.42,-9,0],[136.2,149.2,4.09,-10,0]] },
    strawberry: { label: "a strawberry", colors: ["#E8734A", "#6FA96B"],
      stars: [[99.8,122.8,14.97,25,0],[132.8,104.2,7.34,23,0],[67.2,103.8,4.53,-10,0],[100.2,154.2,15.96,20,0],[71.8,125.2,9.33,-9,0],[126.8,127.8,10.47,8,0],[88.2,97.8,4.06,-14,0],[110.8,97.8,6.73,21,0],[50.2,92.2,11.31,11,0],[150.2,91.2,15.83,-29,0],[79.8,143.2,7.15,-30,0],[54.8,113.8,8.61,7,0],[70.8,88.2,13.18,11,0],[120.2,145.8,8.62,5,0],[128.8,87.8,10.73,28,0],[142.8,117.8,11.23,-24,0],[82.2,111.2,5.45,5,0],[118.2,111.8,4.29,-13,0],[99.8,67.2,5.84,-2,1],[99.8,173.8,5.52,14,0],[98.8,90.2,4.32,-20,0],[77.2,65.8,10.56,25,1],[122.8,65.8,10.34,32,1],[98.8,104.2,8.08,25,0],[99.8,54.2,4.73,10,1],[108.8,137.8,4.12,-14,0],[42.8,105.8,6.35,33,0],[91.8,138.2,4.14,-5,0],[155.2,108.2,5.09,-13,0],[82.8,156.2,4.95,-10,0],[67.8,138.2,5.51,29,0],[87.8,87.2,4.34,17,0],[58.2,126.2,4.04,-22,0],[114.8,86.8,4.5,-33,0],[64.2,60.8,4.39,-29,1],[135.8,60.8,6.91,-28,1],[41.2,81.8,5.36,-3,0],[121.2,102.2,4.8,-23,0],[89.8,71.2,4.95,2,1],[110.2,167.2,4.41,21,0],[84.2,124.8,4.12,10,0],[71.8,112.8,4.52,25,0],[109.2,71.8,5.5,25,1],[131.2,141.2,4.61,-35,0],[90.8,168.8,4.14,4,0],[138.8,132.2,4.42,-3,0],[99.8,44.2,6.32,-16,1],[127.2,113.8,4.35,-4,0],[109.8,108.2,4.33,-9,0],[80.2,101.8,4.73,-36,0],[114.8,131.2,4.64,17,0],[82.2,133.2,4.48,30,0],[38.2,95.8,4.12,18,0],[119.8,156.8,4.12,-31,0],[105.8,85.2,4.14,-23,0],[115.8,119.8,4.11,-23,0],[162.2,103.2,4.09,-35,0],[75.2,151.8,4.38,22,0],[100.2,182.2,4.2,-19,0],[64.2,117.8,4.28,6,0],[60.2,133.8,4.02,-11,0],[55.2,78.8,4.35,-29,0],[33.8,101.8,4.39,-22,0],[152.8,78.2,4.35,-23,0],[106.2,61.8,4.21,22,1],[95.8,82.8,4.66,-31,0],[154.8,117.2,4.38,-36,0],[137.2,77.8,4.37,3,0],[44.2,116.2,4.19,32,0],[164.2,88.8,4.09,-29,0],[93.2,61.2,4.53,-17,1],[50.8,124.8,4.32,19,0],[107.8,176.2,4.3,-17,0],[56.8,58.8,4.18,15,1],[64.8,77.2,4.18,-32,0],[80.8,80.8,4.49,22,0],[118.2,163.8,4.0,-11,0]] },
    heart: { label: "a heart", colors: ["#E58AB0"],
      stars: [[99.8,97.8,14.54,7,0],[134.2,71.8,9.61,-27,0],[64.8,72.8,13.08,-33,0],[99.8,135.8,10.56,-23,0],[132.8,103.2,15.12,30,0],[67.8,104.8,12.22,12,0],[105.8,66.8,13.68,15,0],[82.8,54.8,7.61,-13,0],[153.2,85.2,4.46,-19,0],[46.8,90.2,14.21,14,0],[122.2,127.2,11.57,28,0],[77.8,127.2,4.25,22,0],[125.2,51.2,4.0,12,0],[100.2,157.2,8.54,35,0],[154.2,66.2,13.42,-34,0],[63.8,50.2,4.65,13,0],[86.2,78.8,8.17,-28,0],[118.8,84.8,9.02,32,0],[43.8,68.2,8.65,-3,0],[90.8,117.8,10.6,-28,0],[140.8,50.2,7.71,30,0],[82.2,141.8,11.87,32,0],[115.2,144.8,4.57,1,0],[153.2,99.8,10.55,-22,0],[108.2,115.8,6.48,24,0],[50.2,53.8,4.23,30,0],[64.8,122.2,9.07,15,0],[111.8,49.2,4.1,-34,0],[81.2,93.2,4.93,-30,0],[140.2,86.2,4.86,-1,0],[137.8,121.2,4.91,-17,0],[51.8,108.8,4.75,33,0],[74.2,43.8,4.04,30,0],[122.2,62.8,5.19,-25,0],[69.8,88.8,5.01,-9,0],[96.2,52.8,6.28,15,0],[115.2,105.2,5.04,22,0],[83.8,104.8,5.01,-36,0],[163.2,79.8,6.83,-22,0],[79.8,67.2,6.21,28,0],[146.8,112.8,5.14,23,0],[130.8,42.2,5.92,0,0],[105.8,82.8,4.09,-3,0],[70.8,58.2,4.61,-13,0],[35.8,78.2,4.36,12,0],[87.8,155.2,4.82,-31,0],[77.2,115.8,4.1,29,0],[99.8,169.8,4.77,-26,0],[112.8,154.8,5.26,35,0],[132.2,58.8,4.46,32,0],[90.8,63.8,4.33,21,0],[119.8,42.8,6.46,-31,0],[152.8,51.2,4.94,3,0],[55.2,45.2,6.35,18,0],[83.8,43.2,5.71,22,0],[120.8,72.8,4.88,-13,0],[165.8,92.2,4.03,4,0],[146.2,78.2,4.12,-31,0],[130.8,84.8,4.38,-7,0],[69.2,134.8,4.14,31,0],[41.2,56.8,4.82,34,0],[65.8,41.2,4.06,9,0],[106.2,146.2,4.0,33,0],[43.8,104.2,5.09,4,0],[125.2,142.2,4.01,7,0],[58.2,57.2,4.97,-1,0],[123.8,114.8,4.03,35,0],[115.2,56.8,4.71,10,0],[32.8,92.2,5.24,9,0],[77.8,85.2,4.28,-11,0],[130.8,136.2,4.76,10,0],[106.8,165.2,4.01,4,0],[103.8,125.2,4.18,-19,0],[112.8,137.2,4.22,-36,0],[104.2,47.8,4.69,23,0],[142.8,61.2,4.04,14,0],[121.2,149.2,4.3,-36,0],[91.2,164.2,4.06,-13,0],[52.2,117.8,4.45,33,0],[137.2,130.8,4.25,-33,0],[148.2,43.8,4.13,10,0],[93.2,44.2,4.5,24,0],[32.8,70.8,4.47,12,0],[140.2,39.8,4.02,-10,0],[46.2,47.2,4.19,-7,0],[145.8,121.2,4.19,-17,0],[111.2,41.2,4.09,20,0],[34.8,61.8,4.22,-10,0]] },
    fish: { label: "a fish", colors: ["#6FA5C9"],
      stars: [[87.2,99.8,8.4,-11,0],[121.8,100.2,4.33,-21,0],[53.2,99.8,15.25,-6,0],[105.8,118.2,15.68,4,0],[106.2,81.8,6.61,17,0],[73.2,120.2,6.45,2,0],[73.8,79.2,4.13,-6,0],[125.8,83.2,10.57,32,0],[89.8,72.8,5.15,14,0],[138.8,99.8,12.14,31,0],[162.2,99.8,9.2,-2,0],[57.8,77.8,11.92,30,0],[56.2,121.8,10.24,-10,0],[127.8,116.8,4.3,-35,0],[87.2,129.2,9.32,-13,0],[103.8,97.2,8.96,-33,0],[72.2,93.2,6.12,11,0],[41.2,114.8,4.18,-28,0],[41.8,84.8,6.23,34,0],[34.2,99.8,5.18,23,0],[92.8,85.8,7.28,6,0],[70.8,106.8,7.15,-6,0],[85.8,114.2,5.28,-16,0],[101.8,68.8,5.88,21,0],[78.2,68.2,8.11,14,0],[114.8,71.8,6.4,19,0],[169.2,112.2,7.61,27,0],[169.8,87.2,4.04,-14,0],[121.2,126.2,4.65,-8,0],[67.2,130.8,5.07,-36,0],[115.2,91.8,4.11,-20,0],[137.8,115.8,4.14,-2,0],[80.8,86.2,5.99,-28,0],[139.2,85.2,4.27,-1,0],[119.2,109.8,4.12,15,0],[102.2,133.8,4.76,16,0],[33.2,109.8,5.44,-26,0],[76.2,134.2,4.84,-15,0],[33.2,90.2,4.06,-8,0],[174.8,79.8,6.28,-36,0],[93.2,64.2,4.06,-19,0],[175.2,121.2,5.82,-26,0],[97.2,106.2,4.29,27,0],[45.2,75.8,4.24,10,0],[129.8,124.8,5.11,19,0],[68.2,68.8,4.34,23,0],[42.2,122.8,5.23,24,0],[125.2,71.8,4.42,15,0],[144.8,110.8,4.05,-34,0],[136.2,77.8,4.84,22,0],[149.8,94.8,4.92,26,0],[59.2,133.2,4.03,30,0],[86.2,61.8,4.29,23,0],[173.8,93.8,4.09,30,0],[172.8,102.2,4.09,0,0],[162.2,86.2,4.3,-6,0],[159.2,111.2,4.3,15,0],[34.8,118.2,4.22,1,0],[109.2,136.2,4.06,-16,0],[180.2,71.2,4.25,16,0],[180.2,129.2,4.75,-33,0],[57.2,66.2,4.03,26,0],[118.8,133.8,4.03,-32,0],[109.2,63.2,4.42,-21,0]] }
  };
  var ORDER = Object.keys(SHAPES);

  // ---- styles ----------------------------------------------------------------
  var css = ''
    + '#sgOverlay{position:fixed;inset:0;z-index:9999;display:none;opacity:0;transition:opacity .25s ease;overflow:auto;'
    + 'background:rgba(255,253,247,.55);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);'
    + 'align-items:center;justify-content:center;padding:18px;overscroll-behavior:contain;}'
    + '#sgOverlay.is-open{opacity:1;}'
    + '#sgOverlay .sg-modal{background:var(--cream,#FFFDF7);border:1px solid var(--line,#C0E7F2);border-radius:4px;'
    + 'box-shadow:0 12px 36px rgba(74,51,36,.20);width:100%;max-width:380px;margin:auto;padding:22px 22px 22px;text-align:center;position:relative;}'
    + '#sgOverlay .sg-top{display:flex;align-items:center;justify-content:space-between;margin:0 0 14px;}'
    + '#sgOverlay .sg-order{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--green-soft,#418A9F);}'
    + '#sgOverlay .sg-order b{color:var(--green-deep,#156379);font-size:15px;letter-spacing:0;margin-left:4px;}'
    + '#sgOverlay .sg-x{appearance:none;border:0;background:none;font:inherit;font-size:13px;font-weight:700;color:var(--green-soft,#418A9F);cursor:pointer;padding:4px 0;}'
    + '#sgOverlay .sg-x:hover{color:var(--green-deep,#156379);}'
    + '#sgOverlay .sg-head{font-size:22px;line-height:1.25;font-weight:700;color:var(--green-deep,#156379);margin:0 0 8px;}'
    + '#sgOverlay .sg-body{font-size:15px;line-height:1.5;color:var(--green-soft,#418A9F);margin:0 0 18px;}'
    + '#sgOverlay .sg-body b{color:var(--green-deep,#156379);}'
    + '#sgOverlay .sg-stage{position:relative;width:100%;aspect-ratio:1/1;margin:0 0 14px;background:#fff;border:1px solid var(--line,#C0E7F2);border-radius:3px;overflow:hidden;}'
    + '#sgOverlay .sg-stage svg{display:block;width:100%;height:100%;transition:opacity .35s ease,filter .35s ease;}'
    + '#sgOverlay .sg-stage.is-hidden{aspect-ratio:2/1;transition:aspect-ratio .3s ease;}'
    + '#sgOverlay .sg-stage.is-hidden svg{opacity:0;}'
    + '#sgOverlay .sg-q{position:absolute;inset:0;display:none;align-items:center;justify-content:center;font-size:72px;font-weight:700;color:var(--line,#C0E7F2);}'
    + '#sgOverlay .sg-stage.is-hidden .sg-q{display:flex;}'
    + '#sgOverlay .sg-star{transform-box:fill-box;transform-origin:center;animation:sgPop .32s cubic-bezier(.3,1.6,.6,1) both;}'
    + '@keyframes sgPop{from{transform:scale(0);}to{transform:scale(1);}}'
    + '#sgOverlay .sg-timer{height:8px;border-radius:999px;background:var(--tint,#E6F5F9);overflow:hidden;margin:0 0 8px;}'
    + '#sgOverlay .sg-timer i{display:block;height:100%;width:100%;background:var(--star,#F6E17E);border-radius:999px;transform-origin:left center;}'
    + '#sgOverlay .sg-secs{font-size:14px;color:var(--green-soft,#418A9F);margin:0;min-height:21px;}'
    + '#sgOverlay .sg-secs b{color:var(--green-deep,#156379);font-size:18px;}'
    + '#sgOverlay .sg-row{display:flex;gap:10px;margin:0 0 10px;}'
    + '#sgOverlay .sg-input{flex:1;min-width:0;border:1px solid var(--green-deep,#156379);border-radius:3px;background:#fff;'
    + 'font:inherit;font-size:24px;font-weight:700;color:var(--green-deep,#156379);text-align:center;padding:10px 12px;}'
    + '#sgOverlay .sg-input:focus{outline:2px solid var(--star,#F6E17E);outline-offset:1px;}'
    + '#sgOverlay .sg-input::placeholder{font-size:16px;font-weight:400;color:var(--green-soft,#418A9F);}'
    + '#sgOverlay .sg-btn{appearance:none;display:block;width:100%;background:var(--green-deep,#156379);border:1px solid var(--green-deep,#156379);'
    + 'border-radius:3px;padding:14px 20px;color:var(--cream,#FFFDF7);font-family:inherit;font-weight:700;font-size:16px;cursor:pointer;transition:background .15s ease;}'
    + '#sgOverlay .sg-btn:hover:not(:disabled){background:#0F4E60;border-color:#0F4E60;}'
    + '#sgOverlay .sg-btn:disabled{opacity:.45;cursor:default;}'
    + '#sgOverlay .sg-row .sg-btn{width:auto;flex:none;}'
    + '#sgOverlay .sg-btn.ghost{background:transparent;color:var(--green-deep,#156379);margin-top:10px;}'
    + '#sgOverlay .sg-btn.ghost:hover:not(:disabled){background:var(--tint,#E6F5F9);border-color:var(--green-deep,#156379);}'
    + '#sgOverlay .sg-err{font-size:13px;color:#C98A6B;margin:0 0 8px;min-height:19px;}'
    + '#sgOverlay .sg-reveal{display:flex;align-items:center;gap:14px;text-align:left;margin:0 0 16px;}'
    + '#sgOverlay .sg-reveal svg{width:92px;height:92px;flex:none;background:#fff;border:1px solid var(--line,#C0E7F2);border-radius:3px;}'
    + '#sgOverlay .sg-verdict{font-size:22px;line-height:1.2;font-weight:700;color:var(--brown,#4A3324);margin:0 0 4px;}'
    + '#sgOverlay .sg-facts{font-size:15px;line-height:1.45;color:var(--green-soft,#418A9F);margin:0;}'
    + '#sgOverlay .sg-facts b{color:var(--green-deep,#156379);}'
    + '#sgOverlay .sg-curve{background:var(--tint,#E6F5F9);border:1px solid var(--line,#C0E7F2);border-radius:3px;padding:12px 10px 10px;margin:0 0 16px;}'
    + '#sgOverlay .sg-curve svg{display:block;width:100%;height:auto;overflow:visible;}'
    + '#sgOverlay .sg-rank{font-size:16px;font-weight:700;color:var(--green-deep,#156379);margin:8px 0 2px;}'
    + '#sgOverlay .sg-note{font-size:13px;line-height:1.45;color:var(--green-soft,#418A9F);margin:8px 0 0;}'
    + '#sgOverlay .sg-rank+.sg-note{margin-top:0;}'
    + '#sgOverlay .sg-wait{font-size:14px;color:var(--green-soft,#418A9F);padding:40px 0;margin:0;}'
    + '@media (prefers-reduced-motion:reduce){#sgOverlay .sg-star{animation:none;}#sgOverlay .sg-stage svg{transition:none;}}'
    /* the invitation on the order confirmation */
    + '#successOverlay .so-game{border:1px dashed var(--green-soft,#418A9F);border-radius:3px;padding:14px 16px;margin:0 0 16px;}'
    + '#successOverlay .so-game-title{font-size:15px;font-weight:700;color:var(--brown,#4A3324);margin:0 0 4px;}'
    + '#successOverlay .so-game-body{font-size:14px;line-height:1.5;color:var(--green-soft,#418A9F);margin:0 0 12px;}'
    + '#successOverlay .so-game-btn{appearance:none;display:inline-flex;align-items:center;gap:8px;background:var(--star,#F6E17E);'
    + 'border:1px solid var(--brown,#4A3324);border-radius:3px;padding:10px 18px;font-family:inherit;font-weight:700;font-size:15px;color:var(--brown,#4A3324);cursor:pointer;}'
    + '#successOverlay .so-game-btn svg{width:16px;height:16px;}'
    + '#successOverlay .so-game-btn:hover{filter:brightness(.97);}';

  var styleEl = document.createElement('style');
  styleEl.id = 'starGameStyle';
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ---- small helpers -----------------------------------------------------------
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function loadPlayed() {
    try { var v = JSON.parse(localStorage.getItem(PLAYED_KEY) || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function savePlayed(list) { try { localStorage.setItem(PLAYED_KEY, JSON.stringify(list)); } catch (e) {} }

  // A new picture each time: the first one this phone hasn't played, starting
  // from a random spot so everyone isn't on the apple first.
  function pickShape(skip) {
    var played = loadPlayed();
    var start = Math.floor(Math.random() * ORDER.length);
    for (var i = 0; i < ORDER.length; i++) {
      var id = ORDER[(start + i) % ORDER.length];
      if (played.indexOf(id) === -1 && id !== skip) return { id: id, fresh: true };
    }
    var any = ORDER.filter(function (id) { return id !== skip; });
    return { id: any[Math.floor(Math.random() * any.length)], fresh: false };
  }

  function starsSvg(id, animate) {
    var s = SHAPES[id];
    var out = '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'
      + esc(s.label) + ' made of stars"><defs><path id="sgStarP" d="' + STAR_PATH + '"/></defs>';
    var n = s.stars.length;
    for (var i = 0; i < n; i++) {
      var st = s.stars[i], k = st[2] / 10;
      out += '<g transform="translate(' + st[0] + ' ' + st[1] + ') rotate(' + st[3] + ') scale(' + k.toFixed(3) + ') translate(-12 -12)">'
        + '<use href="#sgStarP" fill="' + s.colors[st[4]] + '"'
        + (animate ? ' class="sg-star" style="animation-delay:' + Math.round(i / n * 450) + 'ms"' : '')
        + '/></g>';
    }
    return out + '</svg>';
  }

  // ---- the curve -------------------------------------------------------------------
  // others: every other player's guess for this picture (may be empty).
  function curveSvg(answer, mine, others) {
    var real = others.length >= MIN_OTHERS;
    var W = 320, H = 132, padB = 26, top = 30, base = H - padB;

    var pool = real ? others.slice() : [];
    var lo = Math.min(answer * 0.4, mine), hi = Math.max(answer * 1.8, mine);
    if (real) {
      var sorted = pool.slice().sort(function (a, b) { return a - b; });
      var p02 = sorted[Math.floor(sorted.length * 0.02)], p98 = sorted[Math.ceil(sorted.length * 0.98) - 1];
      lo = Math.min(lo, p02); hi = Math.max(hi, p98);
    }
    lo = Math.max(0, Math.floor(lo)); hi = Math.ceil(hi);

    // Real: a smoothed outline of everyone's guesses. Stand-in: a plain bell
    // centred on the answer, the way guesses usually spread.
    var dens;
    if (real) {
      var mean = pool.reduce(function (a, b) { return a + b; }, 0) / pool.length;
      var sd = Math.sqrt(pool.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / pool.length) || answer * 0.2;
      var h = Math.max(answer * 0.035, 1.06 * sd * Math.pow(pool.length, -0.2));
      dens = function (x) {
        var t = 0;
        for (var i = 0; i < pool.length; i++) { var z = (x - pool[i]) / h; t += Math.exp(-0.5 * z * z); }
        return t;
      };
    } else {
      var s0 = answer * 0.22;
      dens = function (x) { var z = (x - answer) / s0; return Math.exp(-0.5 * z * z); };
    }

    var N = 90, pts = [], maxY = 0;
    for (var i = 0; i <= N; i++) {
      var x = lo + (hi - lo) * i / N, y = dens(x);
      pts.push([x, y]); if (y > maxY) maxY = y;
    }
    function X(v) { return 6 + (W - 12) * (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo || 1); }
    function Y(d) { return base - (base - top) * (d / (maxY || 1)); }

    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ');
    var area = line + ' L' + X(hi).toFixed(1) + ' ' + base + ' L' + X(lo).toFixed(1) + ' ' + base + ' Z';

    var ax = X(answer), mx = X(mine), my = Y(dens(mine));
    // keep the two labels from sitting on top of each other
    var youAnchor = 'middle', ansAnchor = 'middle';
    if (Math.abs(mx - ax) < 34) {
      if (mine <= answer) { youAnchor = 'end'; ansAnchor = 'start'; } else { youAnchor = 'start'; ansAnchor = 'end'; }
    }
    if (mx < 30) youAnchor = 'start'; if (mx > W - 30) youAnchor = 'end';
    if (ax < 30) ansAnchor = 'start'; if (ax > W - 30) ansAnchor = 'end';

    var deep = 'var(--green-deep,#156379)', soft = 'var(--green-soft,#418A9F)';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'
      + (real ? 'Everyone’s guesses' : 'How close you were') + ': answer ' + answer + ', you guessed ' + mine + '">'
      + '<path d="' + area + '" fill="' + (real ? '#BFDDEA' : '#D8ECF3') + '"/>'
      + '<path d="' + line + '" fill="none" stroke="' + soft + '" stroke-width="2"' + (real ? '' : ' stroke-dasharray="4 4"') + '/>'
      + '<line x1="6" x2="' + (W - 6) + '" y1="' + base + '" y2="' + base + '" stroke="' + soft + '" stroke-width="1"/>'
      + '<line x1="' + ax + '" x2="' + ax + '" y1="' + (top - 8) + '" y2="' + base + '" stroke="' + deep + '" stroke-width="2"/>'
      + '<text x="' + ax + '" y="' + (top - 14) + '" text-anchor="' + ansAnchor + '" font-size="13" font-weight="700" fill="' + deep + '">Answer ' + answer + '</text>'
      + '<line x1="' + mx + '" x2="' + mx + '" y1="' + my + '" y2="' + base + '" stroke="var(--brown,#4A3324)" stroke-width="1.5" stroke-dasharray="2 3"/>'
      + '<g transform="translate(' + mx + ' ' + my + ') scale(.9) translate(-12 -12)"><path d="' + STAR_PATH + '" fill="#F6E17E" stroke="#4A3324" stroke-width="1.6" stroke-linejoin="round"/></g>'
      + '<text x="' + mx + '" y="' + (base + 18) + '" text-anchor="' + youAnchor + '" font-size="13" font-weight="700" fill="var(--brown,#4A3324)">You ' + mine + '</text>'
      + '</svg>';
  }

  function verdict(answer, mine) {
    var off = Math.abs(mine - answer), pct = off / answer;
    if (off === 0) return 'Bullseye!';
    if (pct <= 0.05) return 'So close!';
    if (pct <= 0.15) return 'Sharp eyes!';
    if (pct <= 0.30) return 'Not bad!';
    if (pct <= 0.50) return 'Ooh, a bit off';
    return 'Way off, but fun!';
  }

  // ---- sending a guess -------------------------------------------------------------
  // Answers with everyone's guesses for that picture: [guess, guess, ...],
  // or null if the sheet couldn't be reached.
  function sendGuess(shape, guess, number) {
    var url = window.MF_SCRIPT_URL;
    if (!url || !window.fetch) return Promise.resolve(null);
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 9000) : null;
    var opts = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'guess', shape: shape, guess: guess, number: number || '' }) };
    if (ctrl) opts.signal = ctrl.signal;
    return fetch(url, opts)
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok || !j.guesses || typeof j.guesses !== 'object') return null;
        var list = [];
        Object.keys(j.guesses).forEach(function (k) {
          var v = parseInt(k, 10), c = parseInt(j.guesses[k], 10) || 0;
          if (v > 0) for (var i = 0; i < Math.min(c, 5000); i++) list.push(v);
        });
        return list;
      })
      .catch(function () { return null; })
      .finally(function () { if (timer) clearTimeout(timer); });
  }

  // ---- the overlay ---------------------------------------------------------------
  var overlay, modalBody, orderNumber = '', current = null, tick = null, lastFocus = null;

  function build() {
    if (overlay) return;
    overlay = el('<div id="sgOverlay" aria-hidden="true"><div class="sg-modal" role="dialog" aria-modal="true" aria-label="Star Count game">'
      + '<div class="sg-top"><span class="sg-order">Order<b id="sgOrder"></b></span>'
      + '<button type="button" class="sg-x" id="sgClose">Back to my order</button></div>'
      + '<div id="sgBody"></div></div></div>');
    document.body.appendChild(overlay);
    modalBody = overlay.querySelector('#sgBody');
    overlay.querySelector('#sgClose').addEventListener('click', close);
    overlay.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  function stopTimer() { if (tick) { clearInterval(tick); tick = null; } }

  function showIntro() {
    stopTimer();
    modalBody.innerHTML = ''
      + '<p class="sg-head">Star Count</p>'
      + '<p class="sg-body">A picture made of stars will show for <b>' + LOOK_SECONDS + ' seconds</b>. '
      + 'Guess how many stars are in it, then see how you did against everyone else.</p>'
      + '<button type="button" class="sg-btn" id="sgGo">I’m ready</button>';
    var go = modalBody.querySelector('#sgGo');
    go.addEventListener('click', function () { current = pickShape(); showLook(); });
    go.focus();
  }

  function showLook() {
    stopTimer();
    var id = current.id;
    modalBody.innerHTML = ''
      + '<p class="sg-head">Count the stars!</p>'
      + '<div class="sg-stage" id="sgStage">' + starsSvg(id, true) + '<span class="sg-q" aria-hidden="true">?</span></div>'
      + '<div class="sg-timer"><i id="sgBar"></i></div>'
      + '<p class="sg-secs" id="sgSecs" aria-live="polite"><b>' + LOOK_SECONDS + '</b> seconds left</p>';
    var bar = modalBody.querySelector('#sgBar'), secs = modalBody.querySelector('#sgSecs');
    // the clock starts once the last star has popped in
    setTimeout(function () {
      if (!current || current.id !== id) return;
      var t0 = Date.now(), total = LOOK_SECONDS * 1000;
      tick = setInterval(function () {
        var left = Math.max(0, total - (Date.now() - t0));
        bar.style.transform = 'scaleX(' + (left / total).toFixed(4) + ')';
        var s = Math.ceil(left / 1000);
        secs.innerHTML = '<b>' + s + '</b> second' + (s === 1 ? '' : 's') + ' left';
        if (left <= 0) { stopTimer(); showGuess(); }
      }, 50);
    }, 800);
  }

  function showGuess() {
    var stage = modalBody.querySelector('#sgStage');
    if (stage) stage.classList.add('is-hidden');
    var head = modalBody.querySelector('.sg-head');
    if (head) head.textContent = 'Time’s up! How many stars?';
    var timer = modalBody.querySelector('.sg-timer'); if (timer) timer.remove();
    var secs = modalBody.querySelector('#sgSecs');
    var form = el('<form id="sgForm" novalidate><div class="sg-row">'
      + '<input class="sg-input" id="sgIn" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" placeholder="Your guess" aria-label="Your guess">'
      + '<button type="submit" class="sg-btn" id="sgSubmit">Guess</button></div>'
      + '<p class="sg-err" id="sgErr" aria-live="polite"></p></form>');
    secs.replaceWith(form);
    var input = form.querySelector('#sgIn');
    input.addEventListener('input', function () { input.value = input.value.replace(/\D/g, '').slice(0, 3); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var g = parseInt(input.value, 10);
      if (!(g >= 1 && g <= 999)) { form.querySelector('#sgErr').textContent = 'Type a number from 1 to 999.'; input.focus(); return; }
      showResult(g);
    });
    setTimeout(function () { input.focus(); }, 50);
  }

  function showResult(mine) {
    var id = current.id, s = SHAPES[id], answer = s.stars.length, fresh = current.fresh;
    var off = Math.abs(mine - answer);
    modalBody.innerHTML = ''
      + '<div class="sg-reveal">' + starsSvg(id, false)
      + '<div><p class="sg-verdict">' + verdict(answer, mine) + '</p>'
      + '<p class="sg-facts">There were <b>' + answer + ' stars</b> in ' + esc(s.label) + '. '
      + 'You guessed <b>' + mine + '</b>' + (off ? ', ' + off + ' ' + (mine > answer ? 'too many' : 'too few') : ', exactly right') + '.</p></div></div>'
      + '<div class="sg-curve" id="sgCurve"><p class="sg-wait">Comparing with everyone else…</p></div>'
      + '<button type="button" class="sg-btn" id="sgAgain">Play another</button>'
      + '<button type="button" class="sg-btn ghost" id="sgBack">Back to my order</button>';
    modalBody.querySelector('#sgAgain').addEventListener('click', function () { current = pickShape(id); showLook(); });
    modalBody.querySelector('#sgBack').addEventListener('click', close);

    // Only a phone's first go at a picture counts; a replay has seen the answer.
    var req = fresh ? sendGuess(id, mine, orderNumber) : Promise.resolve(null);
    if (fresh) { var p = loadPlayed(); if (p.indexOf(id) === -1) { p.push(id); savePlayed(p); } }

    req.then(function (all) {
      var box = document.getElementById('sgCurve');
      if (!box || !current || current.id !== id) return;
      var others = [];
      if (all) {
        others = all.slice();
        var me = others.indexOf(mine);          // the list includes this guess
        if (me !== -1) others.splice(me, 1);
      }
      var html = curveSvg(answer, mine, others);
      if (others.length >= MIN_OTHERS) {
        var closer = 0;
        others.forEach(function (g) {
          var d = Math.abs(g - answer);
          if (d > off) closer += 1; else if (d === off) closer += 0.5;
        });
        var pct = Math.round(100 * closer / others.length);
        var sorted = others.slice().sort(function (a, b) { return a - b; });
        var median = sorted[Math.floor(sorted.length / 2)];
        html += '<p class="sg-rank">Closer than ' + pct + '% of players</p>'
          + '<p class="sg-note">' + others.length + ' other people have guessed this one. Most said around ' + median + '.'
          + (fresh ? '' : ' (Replays don’t count.)') + '</p>';
      } else {
        html += '<p class="sg-note">' + (fresh
          ? 'You’re one of the first to guess this one, so here’s a typical spread. Everyone’s guesses will show here as more people play.'
          : 'You’ve played this one before, so this guess isn’t counted.') + '</p>';
      }
      box.innerHTML = html;
    });
  }

  function open(opts) {
    build();
    orderNumber = (opts && opts.number) ? String(opts.number) : '';
    var o = overlay.querySelector('#sgOrder');
    o.textContent = orderNumber; o.parentNode.style.visibility = orderNumber ? '' : 'hidden';
    lastFocus = document.activeElement;
    overlay.style.display = 'flex';
    overlay.setAttribute('aria-hidden', 'false');
    void overlay.offsetWidth;
    overlay.classList.add('is-open');
    showIntro();
  }

  function close() {
    if (!overlay) return;
    stopTimer();
    current = null;
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    setTimeout(function () { if (!overlay.classList.contains('is-open')) overlay.style.display = 'none'; }, 260);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  window.StarGame = { open: open, close: close, shapes: SHAPES };
})();
