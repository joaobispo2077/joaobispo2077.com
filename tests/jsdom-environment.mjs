import JsdomEnvironment from '@jest/environment-jsdom-abstract';
import * as jsdom from 'jsdom';

// Use the same DOM implementation as the discovery checks, including CSS layers.
export default class PortfolioEnvironment extends JsdomEnvironment {
  constructor(config, context) {
    super(config, context, jsdom);
  }
}
