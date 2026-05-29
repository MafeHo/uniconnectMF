import * as fs from 'fs';
import * as path from 'path';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { convert } = require('openapi-to-postmanv2');

const openApiPath = path.resolve(__dirname, '../openapi.json');
const outputPath = path.resolve(__dirname, '../../uniconnect_postman_collection.json');

const spec = JSON.parse(fs.readFileSync(openApiPath, 'utf-8'));

convert(
  { type: 'json', data: spec },
  {
    schemaFaker: true,
    exampleParameters: true,
    requestNameSource: 'fallback',
    includeAuthHeaderInExample: false,
    folderStrategy: 'tags',
    collapseFolders: false,
  },
  (err: Error | null, result: { result: boolean; output?: { type: string; data: Record<string, unknown> }[] }) => {
    if (err) {
      console.error('Error converting OpenAPI to Postman:', err.message);
      process.exit(1);
    }

    if (!result.result || !result.output?.[0]?.data) {
      console.error('Conversion failed: no output data');
      process.exit(1);
    }

    const collection = result.output[0].data as Record<string, unknown>;

    (collection.info as Record<string, unknown>).schema =
      'https://schema.getpostman.com/json/collection/v2.1.0/collection.json';

    collection.variable = [
      {
        key: 'base_url',
        value: 'http://localhost:3000',
        type: 'string',
      },
    ];

    const updateBaseUrl = (items: unknown[]) => {
      for (const item of items) {
        const it = item as Record<string, unknown>;
        if (it.request) {
          const req = it.request as Record<string, unknown>;
          if (typeof req.url === 'object' && req.url) {
            const url = req.url as Record<string, unknown>;
            if (typeof url.raw === 'string') {
              url.raw = (url.raw as string).replace(/http:\/\/localhost:\d+/, '{{base_url}}');
            }
            if (Array.isArray(url.host)) {
              url.host = ['{{base_url}}'];
            }
          }
        }
        if (Array.isArray(it.item)) {
          updateBaseUrl(it.item);
        }
      }
    };

    if (Array.isArray(collection.item)) {
      updateBaseUrl(collection.item);
    }

    fs.writeFileSync(outputPath, JSON.stringify(collection, null, 2), 'utf-8');
    console.log(`Postman collection generated: ${outputPath}`);
  },
);
