const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const publicDir = path.join(__dirname, 'public');
const port = Number(process.env.PORT || 3000);

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}

const orderSchema = {
  table: 'sample_shop.orders',
  columns: [
    { name: 'product_name', type: 'STRING' },
    { name: 'quantity', type: 'INT64' },
    { name: 'unit_price', type: 'NUMERIC' },
    { name: 'order_date', type: 'DATE' }
  ]
};

function extractDraft(text) {
  const match = text.match(/```sql\s*([\s\S]*?)```/i);
  if (!match) throw new Error('Model response did not include a SQL block.');

  const sql = match[1].trim().replace(/;$/, '');
  if (!/^SELECT\b/i.test(sql) || !/sample_shop\.orders/i.test(sql)) {
    throw new Error('Draft was outside the allowed sample-table query scope.');
  }

  const explanation = text.replace(match[0], '').replace(/^\s*Explanation:\s*/i, '').trim();
  return { sql, explanation };
}

async function draftWithVertex(question) {
  const project = process.env.GOOGLE_CLOUD_PROJECT;
  if (!project) throw new Error('GOOGLE_CLOUD_PROJECT is not set.');

  console.log('[Vertex] Loading the Google Gen AI SDK.');
  const { GoogleGenAI } = await import('@google/genai');
  console.log('[Vertex] SDK loaded.');
  console.log('[Vertex] Configuring the Vertex client.');
  const client = new GoogleGenAI({
    vertexai: true,
    project,
    location: process.env.GOOGLE_CLOUD_LOCATION || 'eu'
  });
  console.log('[Vertex] Client configured.');
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const tool = {
    type: 'function',
    name: 'lookup_order_schema',
    description: 'Returns the columns and data types for the sample orders table.',
    parameters: { type: 'object', properties: {} }
  };

  console.log('[Vertex] Sending the question with the schema lookup tool.');
  let interaction = await client.interactions.create({
    model,
    input: `You are a BigQuery SQL coach. You must call lookup_order_schema before answering. Use only that table. Return one read-only SELECT query inside a fenced sql block, then a short line beginning "Explanation:". Do not execute the query.\n\nUser question: ${question}`,
    tools: [tool],
    generation_config: {
      tool_choice: {
        allowed_tools: {
          mode: 'any',
          tools: ['lookup_order_schema']
        }
      }
    }
  });
  console.log('[Vertex] The first model response arrived.');

  const call = interaction.steps?.find((step) => step.type === 'function_call' && step.name === 'lookup_order_schema');
  if (!call) throw new Error('The model did not use the schema tool.');

  console.log('[Vertex] Sending the sample schema; waiting for the SQL draft.');
  interaction = await client.interactions.create({
    model,
    previous_interaction_id: interaction.id,
    input: [{
      type: 'function_result',
      name: call.name,
      call_id: call.id,
      result: JSON.stringify(orderSchema)
    }]
  });
  console.log('[Vertex] The SQL draft arrived.');

  const text = (interaction.steps || [])
    .filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content || [])
    .filter((part) => part.type === 'text')
    .map((part) => part.text || '')
    .join('\n');
  return extractDraft(text);
}

function demoAnswer() {
  return {
    mode: 'demo',
    sql: 'SELECT product_name, SUM(quantity * unit_price) AS total_income\nFROM `sample_shop.orders`\nGROUP BY product_name\nORDER BY total_income DESC\nLIMIT 10',
    explanation: 'Demo response: this groups orders by product, adds up quantity times unit price, and lists the ten highest totals. This draft has not been run.'
  };
}

const server = http.createServer((request, response) => {
  if (request.method === 'POST' && request.url === '/api/coach') {
    let body = '';
    let tooLarge = false;

    request.on('data', (chunk) => {
      body += chunk;
      if (body.length > 10_000) tooLarge = true;
    });

    request.on('end', () => {
      if (tooLarge) {
        sendJson(response, 413, { error: 'Question is too long.' });
        return;
      }

      let payload;
      try {
        payload = JSON.parse(body);
      } catch {
        sendJson(response, 400, { error: 'Request must contain valid JSON.' });
        return;
      }

      if (typeof payload.question !== 'string' || !payload.question.trim()) {
        sendJson(response, 400, { error: 'Please provide a question.' });
        return;
      }

      const question = payload.question.trim();
      if (process.env.AI_MODE !== 'vertex') {
        sendJson(response, 200, demoAnswer());
        return;
      }

      console.log('[Vertex] Request received.');
      draftWithVertex(question)
        .then((draft) => sendJson(response, 200, { mode: 'vertex', ...draft }))
        .catch((error) => {
          console.error('Vertex request failed:', error.message);
          sendJson(response, 502, { error: 'Vertex request failed. Check your project, API access, and authentication.' });
        });
    });
    return;
  }

  const requestedFile = request.url === '/' ? 'angular_js.html' : request.url.slice(1);
  const allowedFiles = new Set(['angular_js.html', 'app.js', 'styles.css']);
  if (request.method !== 'GET' || !allowedFiles.has(requestedFile)) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }

  const filePath = path.join(publicDir, requestedFile);
  const contentType = requestedFile.endsWith('.js')
    ? 'text/javascript'
    : requestedFile.endsWith('.css')
      ? 'text/css'
      : 'text/html';
  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(500);
      response.end('Could not read page file.');
      return;
    }
    response.writeHead(200, { 'Content-Type': `${contentType}; charset=utf-8` });
    response.end(content);
  });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Query Coach running at http://localhost:${port}`);
});
