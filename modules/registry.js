// Liste des modules actifs. Un module ne doit jamais en importer un autre.
import dashboard from './dashboard/index.js';
import goals from './goals/index.js';
import progress from './progress/index.js';
import search from './search/index.js';
import preferences from './preferences/index.js';
import costs from './costs/index.js';

export const modules = [dashboard, goals, progress, search, preferences, costs];
