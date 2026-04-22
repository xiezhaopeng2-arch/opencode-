declare module 'koa-cors' {
  import { Middleware } from 'koa';
  function cors(options?: any): Middleware;
  export default cors;
}

declare module 'koa-logger' {
  import { Middleware } from 'koa';
  function logger(options?: any): Middleware;
  export default logger;
}
