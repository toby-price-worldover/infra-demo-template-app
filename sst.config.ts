/// <reference path=".sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: "infra-demo",
      // In prod, retain resources on stack removal to prevent accidental data loss.
      // For dev/staging, remove everything on teardown to keep costs low.
      removal: input?.stage === "prod" ? "retain" : "remove",
      home: "aws",
    };
  },

  async run() {
    // -------------------------------------------------------------------------
    // Database — Aurora Serverless v2 (PostgreSQL) with Data API enabled.
    //
    // Data API is the key architectural choice here: it lets Lambda talk to
    // Aurora over HTTPS without a VPC, connection pool, or bastion host.
    // Aurora Serverless v2 scales to 0.5 ACU when idle — cheap for dev/staging.
    //
    // After first deploy, run the migration to create tables:
    //   npm run migrate:dev
    // -------------------------------------------------------------------------
    const db = new sst.aws.Aurora("Database", {
      engine: "postgresql",
      dataApi: true,
      database: "appdb",
      scaling: {
        // 0.5 ACU minimum keeps costs low for non-prod stages.
        // Raise max for prod if you expect sustained load.
        min: "0.5 ACU",
        max: "4 ACU",
      },
    });

    // -------------------------------------------------------------------------
    // API Gateway (HTTP API) — single gateway, CORS open for dev convenience.
    // Each route entry below creates its own Lambda function via SST.
    // -------------------------------------------------------------------------
    const fnDefaults = {
      // Link the database — injects Resource.Database.clusterArn / secretArn
      link: [db],
      environment: {
        // Must match the `database` property set on the Aurora component above.
        DATABASE_NAME: "appdb",
      },
    };

    const api = new sst.aws.ApiGatewayV2("Api", {
      cors: {
        allowOrigins: ["*"],
        allowMethods: ["GET", "POST", "OPTIONS"],
        allowHeaders: ["Content-Type"],
      },
      routes: {
        "GET /health": {
          handler: "functions/health.handler",
          ...fnDefaults,
        },
        "GET /notes": {
          handler: "functions/notes.list",
          ...fnDefaults,
        },
        "POST /notes": {
          handler: "functions/notes.create",
          ...fnDefaults,
        },
      },
    });

    // -------------------------------------------------------------------------
    // Frontend — Next.js static export deployed to S3 + CloudFront.
    //
    // SST manages the S3 bucket and CloudFront distribution automatically.
    // The NEXT_PUBLIC_API_URL is baked into the build at deploy time.
    // -------------------------------------------------------------------------
    const site = new sst.aws.StaticSite("Frontend", {
      path: "web",
      build: {
        command: "npm run build",
        output: "out",
      },
      environment: {
        NEXT_PUBLIC_API_URL: api.url,
      },
    });

    // Print these after every deploy so you know where things are.
    return {
      apiUrl: api.url,
      siteUrl: site.url,
    };
  },
});
