document.addEventListener('DOMContentLoaded', () => {
    // Referências aos elementos HTML de Estoque
    const addDescricaoInput = document.getElementById('addDescricao');
    const addQuantidadeInput = document.getElementById('addQuantidade');
    const addPrecoCompraInput = document.getElementById('addPrecoCompra');
    const adicionarEstoqueBtn = document.getElementById('adicionarEstoqueBtn');
    
    // Referências aos elementos HTML de Venda
    const vendaItemSelect = document.getElementById('vendaItem');
    const vendaQuantidadeInput = document.getElementById('vendaQuantidade');
    const vendaPrecoVendaInput = document.getElementById('vendaPrecoVenda');
    const registrarVendaBtn = document.getElementById('registrarVendaBtn');

    // Referências aos elementos de Exibição e Ação
    const totalLucrosSpan = document.getElementById('totalLucros');
    const totalReceitaSpan = document.getElementById('totalReceita');
    const totalCustoSpan = document.getElementById('totalCusto');
    const listaItensTbody = document.getElementById('listaItens');
    const limparTudoBtn = document.getElementById('limparTudo');
    const exportarDadosBtn = document.getElementById('exportarDados');
    const modal = document.getElementById('modal');
    const modalTitulo = document.getElementById('modal-titulo');
    const modalDetailsContent = document.getElementById('modal-details-content');
    const closeBtn = document.querySelector('.close-button');

    let itens = [];

    // Funções de formatação
    const formatarMoeda = (valor) => `R$ ${valor.toFixed(2).replace('.', ',')}`;

    // Carrega os dados do Local Storage
    const carregarItens = () => {
        const storedItens = localStorage.getItem('controleDeEstoque');
        if (storedItens) {
            itens = JSON.parse(storedItens);
        }
        renderizarApp();
    };

    // Salva os dados no Local Storage
    const salvarItens = () => {
        localStorage.setItem('controleDeEstoque', JSON.stringify(itens));
    };

    // Renderiza a interface completa
    const renderizarApp = () => {
        renderizarDropdown();
        renderizarTabela();
        renderizarSumario();
        salvarItens();
    };

    // Renderiza o painel de resumo
    const renderizarSumario = () => {
        let custoTotal = 0;
        let receitaTotal = 0;
        
        itens.forEach(item => {
            custoTotal += item.custoTotal;
            receitaTotal += item.receitaTotal;
        });
        
        const lucroTotal = receitaTotal - custoTotal;

        totalLucrosSpan.textContent = formatarMoeda(lucroTotal);
        totalReceitaSpan.textContent = formatarMoeda(receitaTotal);
        totalCustoSpan.textContent = formatarMoeda(custoTotal);
    };

    // Renderiza a lista de itens na tabela
    const renderizarTabela = () => {
        listaItensTbody.innerHTML = '';
        itens.forEach((item, index) => {
            const lucroItem = item.receitaTotal - item.custoTotal;
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.descricao}</td>
                <td>${item.estoque}</td>
                <td style="color: ${lucroItem >= 0 ? 'var(--success-color)' : 'var(--danger-color)'}; font-weight: bold;">
                    ${formatarMoeda(lucroItem)}
                </td>
                <td>
                    <button class="action-btn detalhes-btn" data-index="${index}">Detalhes</button>
                    <button class="action-btn delete-btn" data-index="${index}">Excluir</button>
                </td>
            `;
            listaItensTbody.appendChild(tr);
        });
    };

    // Renderiza o dropdown com os itens em estoque
    const renderizarDropdown = () => {
        vendaItemSelect.innerHTML = '<option value="">Selecione um item...</option>';
        itens.forEach((item, index) => {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = item.descricao;
            vendaItemSelect.appendChild(option);
        });
    };

    // Adiciona item ao estoque
    adicionarEstoqueBtn.addEventListener('click', () => {
        const descricao = addDescricaoInput.value.trim();
        const quantidade = parseInt(addQuantidadeInput.value);
        const precoCompra = parseFloat(addPrecoCompraInput.value);

        if (descricao === '' || isNaN(quantidade) || quantidade <= 0 || isNaN(precoCompra) || precoCompra <= 0) {
            alert('Por favor, preencha todos os campos com valores válidos para adicionar ao estoque.');
            return;
        }

        const itemExistente = itens.find(item => item.descricao.toLowerCase() === descricao.toLowerCase());

        if (itemExistente) {
            itemExistente.estoque += quantidade;
            itemExistente.custoTotal += (quantidade * precoCompra);
        } else {
            itens.push({
                descricao,
                estoque: quantidade,
                custoTotal: quantidade * precoCompra,
                receitaTotal: 0
            });
        }

        addDescricaoInput.value = '';
        addQuantidadeInput.value = '';
        addPrecoCompraInput.value = '';

        renderizarApp();
    });

    // Registra uma venda
    registrarVendaBtn.addEventListener('click', () => {
        const index = vendaItemSelect.value;
        const quantidade = parseInt(vendaQuantidadeInput.value);
        const precoVenda = parseFloat(vendaPrecoVendaInput.value);

        if (index === '' || isNaN(quantidade) || quantidade <= 0 || isNaN(precoVenda) || precoVenda <= 0) {
            alert('Por favor, selecione um item e preencha a quantidade e o preço de venda.');
            return;
        }

        const item = itens[index];
        if (quantidade > item.estoque) {
            alert(`Você não tem estoque suficiente. Estoque atual: ${item.estoque}`);
            return;
        }
        
        item.estoque -= quantidade;
        item.receitaTotal += quantidade * precoVenda;

        vendaItemSelect.value = '';
        vendaQuantidadeInput.value = '';
        vendaPrecoVendaInput.value = '';
        
        renderizarApp();
    });

    // Eventos da tabela
    listaItensTbody.addEventListener('click', (event) => {
        const target = event.target;
        if (target.classList.contains('delete-btn')) {
            const index = parseInt(target.dataset.index);
            itens.splice(index, 1);
            renderizarApp();
        } else if (target.classList.contains('detalhes-btn')) {
            const index = parseInt(target.dataset.index);
            abrirModalDetalhes(index);
        }
    });

    limparTudoBtn.addEventListener('click', () => {
        if (confirm('Tem certeza que deseja limpar todos os dados? Esta ação é irreversível.')) {
            itens = [];
            renderizarApp();
        }
    });

    exportarDadosBtn.addEventListener('click', () => {
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Descricao,Estoque,Lucro Total,Custo Total,Receita Total\n";

        itens.forEach(item => {
            const lucroTotal = item.receitaTotal - item.custoTotal;
            const row = [
                `"${item.descricao}"`,
                item.estoque,
                lucroTotal,
                item.custoTotal,
                item.receitaTotal
            ].join(",");
            csvContent += row + "\n";
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "controle_estoque.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    const abrirModalDetalhes = (index) => {
        const item = itens[index];
        const lucroItem = item.receitaTotal - item.custoTotal;
        
        modalTitulo.textContent = item.descricao;
        modalDetailsContent.innerHTML = `
            <p><strong>Estoque Atual:</strong> ${item.estoque}</p>
            <p><strong>Custo Total:</strong> ${formatarMoeda(item.custoTotal)}</p>
            <p><strong>Receita Total:</strong> ${formatarMoeda(item.receitaTotal)}</p>
            <p><strong>Lucro Total:</strong> <span style="color: ${lucroItem >= 0 ? 'var(--success-color)' : 'var(--danger-color)'}; font-weight: bold;">${formatarMoeda(lucroItem)}</span></p>
        `;
        modal.style.display = 'block';
    };

    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });

    window.addEventListener('click', (event) => {
        if (event.target == modal) {
            modal.style.display = 'none';
        }
    });

    carregarItens();
});