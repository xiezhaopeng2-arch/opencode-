import { defineConfig } from 'prisma/config';

export default defineConfig({
  datasources: {
    db: {
      url: "mysql://root:password@localhost:3306/creative_mall"
    }
  }
});