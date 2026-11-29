# **TAREFA 11 \- UC3**

## **Redefinição de Senha do Windows e Testes Comparativos com Hiren's BootCD PE**

### **Referências Curriculares:**

* #### **Unidade Curricular:**

  * UC 3 – Planejar e executar a manutenção de computadores (72h)

* #### **Indicadores Mobilizados:**

  * **Indicador 1:** Planeja e organiza a utilização dos recursos conforme as necessidades da demanda do cliente e o ambiente de trabalho.  
  * **Indicador 5:** Verifica e corrige problemas físicos, lógicos e de conectividade de acordo com as recomendações dos fabricantes.  
  * **Indicador 7:** Testa o funcionamento do computador, dos periféricos e a conectividade da rede por meio de instrumentos e softwares específicos conforme as recomendações técnicas de cada fabricante.

### **Objetivo:**

Importar uma VM com Windows 10 cuja senha local é desconhecida, registrar um **snapshot** do estado original, testar as **três ferramentas de redefinição de senha do Windows** presentes no **Hiren's BootCD PE (v1.0.8)** (***Windows Login Unlocker**, **NT Password Edit*** e ***Lazesoft Password Recovery***) revertendo o snapshot a cada teste e, por fim, executar as instruções internas armazenadas no sistema.

### **Desenvolvimento:**

#### **1. Importação da VM e Criação do Snapshot Base**

> 1. No **Oracle VM VirtualBox**, acesse **Arquivo \> Importar Appliance...** *(Ctrl \+ I)* e selecione:
> \\\\172.16.16.53\\atividades\\ISOs\\Windows\\Importação\\VM Padrão \- Windows 10.ova
> 1. Renomeie a VM para ***W10-HBCD-SeuNome*** e conclua a importação.
>
> 1. Com a VM **desligada** (antes de iniciar ou anexar *ISOs*), acesse a aba **Instantâneos (Snapshots)** e crie um snapshot:  
>
>* **Nome:** Estado Inicial \- Senha Desconhecida

#### **2. Teste das 3 Ferramentas de Senha (Ciclo com Snapshot)**

Acesse o menu **All Programs \> Security \> Passwords** do **Hiren's BootCD PE (v1.0.8)** e teste individualmente os três utilitários abaixo:

> 1. **Windows Login Unlocker** (selecionar o usuário local e clicar em *Reset / Unlock*).
>
> 1. **NT Password Edit (NTPWEdit)** (abrir o arquivo SAM, selecionar o usuário, clicar em *Change password* deixando em branco e clicar em *Save changes*).
>
> 1. **Lazesoft Password Recovery** (selecionar *Reset Windows Password* \> avançar \> escolher a instalação do Windows e o usuário local \> clicar em *Reset/Unlock*).

##### **Execute o ciclo abaixo para cada uma das 3 ferramentas:**

> 1. **Preparar Boot:** Anexe a ISO *HBCD\_PE\_x64.iso (v1.0.8)* no drive óptico da VM e inicialize pelo CD/DVD.
>
> 1. **Redefinir Senha:** Abra a ferramenta da vez, localize a instalação do Windows (C:\\Windows), selecione a conta do usuário local e limpe/redefina a senha.
>
> 1. **Validar Acesso:** Desligue a VM, remova a ISO do drive óptico, inicie o Windows 10 e confirme que o login na conta do usuário foi liberado.
>
> 1. **Reverter Estado:** Desligue a VM, abra a aba **Instantâneos** no VirtualBox, restaure o snapshot **Estado Inicial \- Senha Desconhecida** (desmarcando a opção de criar novo snapshot do estado atual) e repita o ciclo com a próxima ferramenta.
>

#### **3. Execução das Instruções Internas da VM**

> 1. Após validar a terceira ferramenta (mantendo o Windows 10 acessível), faça login no sistema.
>
> 1. Localize o arquivo de instruções dentro da VM (verifique a **Área de Trabalho**, **Documentos** ou raiz **C:\\**).
>
> 1. Execute integralmente todas as tarefas solicitadas no documento interno.
>

### **Evidências:**

Reúna as seguintes capturas de tela (com a janela da VM visível):

> 1. **Árvore de Snapshots** no VirtualBox exibindo o Estado Inicial \- Senha Desconhecida.
>
> 1. **Evidências das 3 Ferramentas:** Pr para cada utilitário (**Windows Login Unlocker**, **NT Password Edit** e **Lazesoft Password Recovery**) demonstrando a redefinição no HBCD PE e o Windows 10 desbloqueado.
>
> 1. **Execução das instruções internas** comprovando a conclusão de todas as solicitações encontradas dentro da VM.

### **Entrega (Pull Request):**

#### **1. Estrutura de Pastas**

Todas as evidências devem ficar dentro do diretório `entregas/`. Cada aluno deve criar uma **pasta com o seu nome** dentro de `entregas/` e salvar os seus prints dentro dela, também identificados com o seu nome:

```text
0012_uc3_tarefa11/
├── README.md
└── entregas/
    └── seu-nome-sobrenome/
        ├── seu-nome-print1.png
        ├── seu-nome-print2.png
        └── seu-nome-print3.png
```

> **Atenção:** *Não altere nem remova as pastas ou arquivos de outros colegas.*

---

#### **2. Passo a Passo para Envio**

> 1. Faça um **Fork** deste repositório para o seu perfil no GitHub.
>
> 1. Crie uma **branch** para a sua entrega (ex.: `entrega/seu-nome`).
>
> 1. Crie a sua pasta dentro de `entregas/` e adicione os prints devidamente nomeados.
>
> 1. Realize o **Commit** e o **Push** para o seu fork.
>
> 1. Abra um **Pull Request (PR)** da sua branch para a branch `main` deste repositório principal, informando seu nome completo no título.

---

#### **3. Avaliação e Aprovação**

* Seu Pull Request passará pela revisão do professor.
* Estando tudo correto, o PR será aprovado e integrado (**Merge**) ao repositório principal.

### **Matriz de Avaliação Formativa (Modelo Pedagógico Senac)**

| Critério de Desempenho | Indicador (UC 3\) |
| :---: | :---: |
| **Controle de Estado (Snapshots):** Importou o *.ova*, criou o snapshot antes das intervenções e restaurou o estado original entre os três testes. | Indicador 1 |
| **Operação dos Utilitários de Senha:** Executou e validou as três ferramentas de redefinição do banco *SAM* do *HBCD PE* sem corromper o sistema. | Indicador 5 |
| **Homologação e Tarefas Internas:** Acessou o Windows 10 e cumpriu integralmente as instruções armazenadas na VM. | Indicador 5 e Indicador 7 |
