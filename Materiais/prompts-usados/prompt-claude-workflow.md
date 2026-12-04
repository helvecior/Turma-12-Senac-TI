Olá Claude, estou te trazendo o primeiro chat para você compreender o meu plano para esse repositorio que fiz para minha turma de técnico de informática no senac. 

Estou desenvolvendo como o repositório irá funcionar e já tenho ele pronto. No entanto, quero adicionar algumas funcionalidades para ele. 

A funcionalidade que quero melhorar é a de uma action que criei para que ao executar o workflow entitulado: "createUCdirectory", fosse criado a partir de uma pasta modelo, uma pasta principal chamada Tarefa "X" (duas pastas (materiais e entregas) e um arquivo README para ser o guia da tarefa. Esse workflow também já cria e UC (Unidade Curricular), caso ela não exista. 

O que eu quero adicionar é a funcionalidade de ao executar o workflow, já criar um README preenchido com o a tarefa formulada e os outros campos preenchidos. 

Vou anexar o documento readme da versão original que tem os campos a serem preenchidos. 

Há duas versões desse documento do workflow no meu repositorio:

* 1ª versão: criada pelo chatgpt e apenas copia a pasta modelo e renomeia do documento modelo-readme para readme, também usa a função sed do bash para substituir trechos que reflitam a UC selecionada e a tarefa também 
* 2ª versão: criada pelo chatgpt e foi criada (ainda sem testes) para ser capaz de preencher as informações específicas do README como qual os indicadores da UC (dentro da ementa do curso, na pasta de configurações) , instruções da tarefa (conseguida no campo de entrada do workflow), processos necessários e outras informações (conseguidos na internet e em documentos oficiais e confiáveis).


A ideia principal do workflow é criar um "atalho" que crie uma estrutura padronizada das tarefas novas de uma Unidade Curricular em andamento. Cada tarefa terá nela um README que descreva as etapas da atividade (os componentes desejado em detalhe estão no modelo fornecido). 

O intuito disso é facilitar o processo de criação da atividade provendo uma estrutura previamente formulada e preenchida, evitando longos processos de digitação e abrindo espaço para o professor tirar dúvidas dos alunos. É desejável que a IA usada pelo workflow seja a IA do próprio GitHub, e caso ela não possa ser usada, seria usada a IA do professor (gemini). Para o momento, vamos fazer a versão usando a IA do GitHub. O ideal é que seja um modelo aplicável a diversos serviços de IA, ou seja, seja modulável. 

Para ver as duas versões diferentes no meu repositório, pode consultar as duas branches que existem nele.
