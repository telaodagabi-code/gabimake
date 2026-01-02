/**
 * TEST STRIPE WEBHOOK LOCALLY
 * 
 * Este script simula um evento 'checkout.session.completed' do Stripe enviando um POST
 * diretamente para sua rota de webhook local.
 * 
 * REQUISITOS:
 * 1. O servidor Next.js deve estar rodando (npm run dev)
 * 2. Você deve ter um USER_ID válido do seu banco Supabase.
 * 
 * USO:
 * node scripts/mock-stripe-webhook.js <USER_ID> <CREDITS>
 */

const http = require('http');

const userId = process.argv[2];
const credits = process.argv[3] || '50';

if (!userId) {
    console.error('❌ Erro: Você deve fornecer um USER_ID.');
    console.log('Uso: node scripts/mock-stripe-webhook.js <USER_ID> [CREDITS]');
    process.exit(1);
}

// Simulando invoice.payment_succeeded para assinaturas
// Nota: O código do webhook busca metadata da subscription via API,
// então para mock local vamos usar um evento que passa metadata direto
const body = JSON.stringify({
    type: 'checkout.session.completed',
    data: {
        object: {
            id: 'cs_test_mock_' + Date.now(),
            amount_total: 2990,
            currency: 'brl',
            subscription: null, // Sem subscription = usa metadata direto
            metadata: {
                userId: userId,
                credits: credits
            }
        }
    }
});

const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/webhooks/stripe',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': body.length,
        // Nota: O webhook real valida a assinatura. 
        // Para este teste funcionar, você deve COMENTAR temporariamente a validação de assinatura 
        // no arquivo src/app/api/webhooks/stripe/route.ts durante o teste local.
        'stripe-signature': 'mock_signature'
    }
};

console.log(`🚀 Enviando webhook simulado para o usuário: ${userId}...`);
console.log(`📦 Pacote: ${credits} créditos.`);

const req = http.request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        if (res.statusCode === 200) {
            console.log('✅ Sucesso! Webhook processado.');
            console.log('Resposta:', data);
        } else {
            console.error(`❌ Erro: Servidor retornou status ${res.statusCode}`);
            console.log('Resposta:', data);
        }
    });
});

req.on('error', (error) => {
    console.error('❌ Erro na requisição:', error.message);
    console.log('Certifique-se de que o servidor (npm run dev) está rodando em localhost:3000');
});

req.write(body);
req.end();
