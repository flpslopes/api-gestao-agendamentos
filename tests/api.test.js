'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { criarServidor } = require('../src/server');

let servidor;
let base;
const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer demo-token' };

before(async () => {
  servidor = criarServidor();
  await new Promise((resolve) => servidor.listen(0, resolve));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

const valido = {
  titulo: 'Manutenção do projetor',
  recurso: 'sala-01',
  responsavel: 'Felipe',
  inicio: '2027-01-10T10:00:00Z',
  fim: '2027-01-10T11:00:00Z',
};

test('health responde sem token', async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
});

test('sem token retorna 401', async () => {
  const res = await fetch(`${base}/agendamentos`);
  assert.equal(res.status, 401);
});

test('CRUD completo de agendamento', async () => {
  const criado = await fetch(`${base}/agendamentos`, {
    method: 'POST', headers, body: JSON.stringify(valido),
  });
  assert.equal(criado.status, 201);
  const item = await criado.json();
  assert.equal(item.titulo, valido.titulo);

  const lista = await (await fetch(`${base}/agendamentos?recurso=sala-01`, { headers })).json();
  assert.equal(lista.agendamentos.length, 1);

  const atualizado = await fetch(`${base}/agendamentos/${item.id}`, {
    method: 'PUT', headers, body: JSON.stringify({ titulo: 'Manutenção remarcada' }),
  });
  assert.equal(atualizado.status, 200);
  assert.equal((await atualizado.json()).titulo, 'Manutenção remarcada');

  const removido = await fetch(`${base}/agendamentos/${item.id}`, { method: 'DELETE', headers });
  assert.equal(removido.status, 204);
  const depois = await fetch(`${base}/agendamentos/${item.id}`, { headers });
  assert.equal(depois.status, 404);
});

test('conflito de horário no mesmo recurso retorna 409', async () => {
  await fetch(`${base}/agendamentos`, { method: 'POST', headers, body: JSON.stringify(valido) });
  const conflito = await fetch(`${base}/agendamentos`, {
    method: 'POST', headers,
    body: JSON.stringify({ ...valido, inicio: '2027-01-10T10:30:00Z', fim: '2027-01-10T11:30:00Z' }),
  });
  assert.equal(conflito.status, 409);
  // Mesmo horário em outro recurso é permitido.
  const outroRecurso = await fetch(`${base}/agendamentos`, {
    method: 'POST', headers, body: JSON.stringify({ ...valido, recurso: 'sala-02' }),
  });
  assert.equal(outroRecurso.status, 201);
});

test('validação rejeita fim antes do início e campos faltando', async () => {
  const invertido = await fetch(`${base}/agendamentos`, {
    method: 'POST', headers,
    body: JSON.stringify({ ...valido, recurso: 'sala-09', fim: '2027-01-10T09:00:00Z' }),
  });
  assert.equal(invertido.status, 400);
  const semTitulo = await fetch(`${base}/agendamentos`, {
    method: 'POST', headers, body: JSON.stringify({ recurso: 'sala-09' }),
  });
  assert.equal(semTitulo.status, 400);
});
