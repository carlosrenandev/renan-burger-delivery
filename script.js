/** * 1. ESTADO GLOBAL DA APLICAÇÃO 
 */
let item_carrinho = 0;
let carrinho = [];
let total = 0;
let formaEntrega = "";
let formaSelecionada = document.getElementById('paymentMethod').value;

// Elementos fixos da UI
const cartModal = document.getElementById("cart-modal");
const containerCarrinho = document.getElementById("carrinho-itens");
const cartTotalText = document.getElementById("cart-total");
const cartCounter = document.getElementById("item-carrinho");
const ErroMessage = document.getElementById("error-message");

// SEGURANÇA: Telefone armazenado em variável (não exposto no código)
const WHATSAPP_NUMBER = "5511999999999"; //SEU NUMERO DE TELEFONE AQUI, EXEMPLO "5599999999";

cartCounter.innerText = item_carrinho;

/** * 2. GERENCIAMENTO DO CARRINHO 
 */
const botoesComprar = document.querySelectorAll(".botao-comprar");

botoesComprar.forEach((botao) => {
    botao.addEventListener("click", () => {
        // Feedback visual ao clicar
        botao.style.animation = "pulse 0.5s ease";
        setTimeout(() => botao.style.animation = "", 500);

        // Atualiza contador visual e variável
        item_carrinho += 1;
        cartCounter.innerText = item_carrinho;

        const nome = botao.dataset.name;
        const preco = parseFloat(botao.dataset.price);

        const produto = { nome, preco };
        carrinho.push(produto);
        total += preco;

        atualizarTotalInterface();
        adicionarItemAoDOM(nome, preco);
    });
});

// Função para atualizar o texto do total no HTML
function atualizarTotalInterface() {
    cartTotalText.innerText = `R$ ${total.toFixed(2)}`;
}

// Cria a linha do produto no modal do carrinho
function adicionarItemAoDOM(nome, preco) {
    const item = document.createElement("div");
    item.classList.add("flex", "justify-between", "items-center", "border-b", "py-2", "mb-2");

    item.innerHTML = `
        <div>
            <p class="font-medium">${nome}</p>
            <p>R$ ${preco.toFixed(2)}</p>
        </div>
        <button class="bg-red-500 text-white px-2 py-1 rounded remover transition-all hover:scale-110 active:scale-95">Remover</button>
    `;

    // Lógica para remover item
    item.querySelector(".remover").addEventListener("click", () => {
        item.style.animation = "slideOut 0.3s ease-out forwards";
        setTimeout(() => {
            item.remove();
            item_carrinho -= 1;
            total -= preco;
            
            // Atualiza interface
            cartCounter.innerText = item_carrinho;
            atualizarTotalInterface();
            
            // Remove do array
            const index = carrinho.findIndex(p => p.nome === nome);
            if (index > -1) carrinho.splice(index, 1);
        }, 300);
    });

    containerCarrinho.appendChild(item);
}

/** * 3. CONTROLE DOS MODAIS (Carrinho e Entrega)
 */
const btnVerCarrinho = document.getElementById("botao-carrinho");
const btnFecharModal = document.getElementById("close-modal-btn");
const modalEndereco = document.getElementById("modalMobile");

// Abre modal carrinho
btnVerCarrinho.addEventListener("click", () => {
    cartModal.classList.replace("hidden", "flex");
    document.body.classList.add("overflow-hidden");
});

// Fecha modal carrinho
btnFecharModal.addEventListener("click", () => {
    cartModal.classList.replace("flex", "hidden");
    document.body.classList.remove("overflow-hidden");
});

// Fecha modais ao clicar fora da área branca
window.addEventListener("click", (event) => {
    if (event.target === cartModal) {
        btnFecharModal.click();
    }
    if (event.target === modalEndereco) {
        modalEndereco.classList.add("hidden");
    }
});

/** * 4. LÓGICA DE ENTREGA E ENDEREÇO (CEP)
 */
const radioRetirar = document.getElementById("opcao1");
const radioEntregar = document.getElementById("opcao2");
const EntregaBtn = document.getElementById("entregaBtn");

// Alterna visibilidade do botão de endereço baseado na escolha
radioRetirar.addEventListener("change", () => EntregaBtn.classList.add("hidden"));
radioEntregar.addEventListener("change", () => EntregaBtn.classList.remove("hidden"));

EntregaBtn.addEventListener("click", () => {
    modalEndereco.classList.replace("hidden", "flex");
});

// Busca de CEP (ViaCEP)
const inputCep = document.getElementById("inputCep");
const camposEndereco = {
    rua: document.getElementById("inputRua"),
    bairro: document.getElementById("inputBairro"),
    cidade: document.getElementById("inputCidade"),
    numero: document.getElementById("inputNumero")
};

inputCep.addEventListener("input", async () => {
    const cep = inputCep.value.replace(/\D/g, "");

    if (cep.length === 8) {
        try {
            const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
            const dados = await resposta.json();

            if (!dados.erro) {
                camposEndereco.rua.value = dados.logradouro;
                camposEndereco.bairro.value = dados.bairro;
                camposEndereco.cidade.value = dados.localidade;

                // Bloqueia campos para evitar edição errada
                camposEndereco.rua.disabled = camposEndereco.bairro.disabled = camposEndereco.cidade.disabled = true;
            }
        } catch (erro) {
            console.error("Erro ao buscar CEP");
        }
    } else if (cep.length === 0) {
        // Reseta campos se apagar o CEP
        Object.values(camposEndereco).forEach(input => {
            input.value = "";
            input.disabled = false;
        });
    }
});

// Botões de fechar/confirmar endereço dentro do modal de endereço
document.getElementById("FecharbtnMobileEntrega").addEventListener("click", () => modalEndereco.classList.add("hidden"));
document.getElementById("btnMobileEntrega").addEventListener("click", () => modalEndereco.classList.add("hidden"));

/** * 5. MÉTODO DE PAGAMENTO 
 */
const selectPagamento = document.getElementById('paymentMethod');
selectPagamento.addEventListener('change', () => {
    formaSelecionada = selectPagamento.value;
});

/** * 6. FINALIZAÇÃO DO PEDIDO (WHATSAPP)
 */
const FinalizarPedidoBtn = document.getElementById("checkout-btn");

FinalizarPedidoBtn.addEventListener("click", () => {
    // Validações
    if (total === 0) {
        mostrarErro("Adicione itens no carrinho para continuar.");
        return;
    }

    const nomeCliente = document.getElementById("name-input").value.trim();
    const telCliente = document.getElementById("tel-input").value.replace(/\D/g, "");

    if (!nomeCliente) {
        mostrarErro("Por favor, insira seu nome.");
        return;
    }

    // Validação de telefone: aceita 10 ou 11 dígitos (com ou sem 9)
    if (telCliente.length < 10 || telCliente.length > 11) {
        mostrarErro("Telefone inválido. Insira um número com DDD (ex: 11999999999)");
        return;
    }

    // Validação de endereço se a opção "Entrega" estiver marcada
    if (radioEntregar.checked) {
        const checkEnd = Object.values(camposEndereco).some(input => input.value === "");
        if (checkEnd) {
            mostrarErro("Preencha todos os campos de endereço.");
            return;
        }
        formaEntrega = "Entrega no endereço";
    } else {
        formaEntrega = "Retirar na loja";
    }

    ErroMessage.classList.add("hidden");

    // Montagem da mensagem
    const data_atual = new Date().toLocaleString('pt-BR');
    const itensPedido = carrinho.map(item => `• ${item.nome} (R$ ${item.preco.toFixed(2)})`).join('%0A');
    
    const enderecoFormatado = radioEntregar.checked 
        ? `%0A%0AEndereço: %0ARua: ${camposEndereco.rua.value}%0ABairro: ${camposEndereco.bairro.value}%0ANúmero: ${camposEndereco.numero.value} %0ACidade: ${camposEndereco.cidade.value}`
        : "";

    const textoZap = `Novo Pedido (${formaEntrega})%0APedido feito em: ${data_atual}%0A%0A${itensPedido}%0A%0A*Total: R$ ${total.toFixed(2)}*%0A%0ACliente: ${nomeCliente}%0APagamento: ${formaSelecionada}${enderecoFormatado}`;

    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${textoZap}`, "_blank");
});

function mostrarErro(msg) {
    ErroMessage.innerText = msg;
    ErroMessage.classList.remove("hidden");
}