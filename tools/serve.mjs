// npm start: serves the game on this computer
import { serve } from './test/view.mjs';
const [, u] = await serve(); console.log('DISTRICT is running at ' + u + '/');
