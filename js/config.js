/* Site configuration. Never put secret keys here: this file is public. */
window.FH_CONFIG = {
  // URL of the deployed server/worker.js. Empty = header tools offer paste mode only.
  headerApi: 'https://fusionhub-headers.fusionhub-ind.workers.dev',
  // Google Analytics ID (public). Loads only after the visitor agrees. Empty = off.
  analyticsId: 'G-78MDV74DXC',
  // URL of the deployed worker's assistant route, e.g. https://NAME.workers.dev/assistant
  // Empty = the AI Assistant panel says it is not switched on and offers tool search.
  assistantApi: 'https://fusionhub-headers.fusionhub-ind.workers.dev/assistant',
  // Newsletter signup form. Empty = no pop-up.
  newsletterUrl: 'https://forms.visme.co/formsPlayer/n08wgnj4-subscribe-form'
};
