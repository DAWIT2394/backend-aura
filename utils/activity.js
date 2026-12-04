import Activity from '../models/Activity.js';

/** Records a content change for the dashboard feed. Never blocks or throws. */
export function logActivity(action, entity, title = '') {
  Activity.create({ action, entity, title }).catch((err) =>
    console.warn('Could not record activity:', err.message)
  );
}
