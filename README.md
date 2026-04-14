# NeoTex Markup Language.

## What is NeoTex:
NeoTex is a markup language inspired my the LaTeX and Markdown markup languages.

## What does NeoTex aspire to be:
It aspires to be a viable option to create both dynamic and static documents, following its design manifesto.

## Motivation for NeoTex creation:
I wanted to create a markup language that helped me overcome the limitations of markdown, plus having the simplification that LaTeX lacks.

Additionally, I also wanted to have a deeper understanding of what documents are, how and why we design them the way we do, why we use them, and what are their purpose.

Finally, I wanted to explore a paradigm of document design that overcame the difficulty of documents always having static information (Such as not being able to sort a list by some parameter).

## Objectives of NeoTex:

To create a markup language that will enable me to:

- To create documents with similar ease to Markdown, and similar design power of LaTeX.

- To create documents which design structure follows the latest knowledge on the Information and Library Sciences.

- To create documents with dynamic features that can also be transformed into a static equivalent.

## Design Manifesto
Under NeoTex document design philosophy, we distinguish between static, and dynamic documents.

`Static` documents are those which information can't change. An example would be a printed document, or most PDF's.

On the contrary, `Dynamic` documents are those which information can change. An example could be NeoTex document.

Note that static documents are a subset of dynamic documents, as any static document can be represented as a dynamic documents which contents doesn't change.

Its not content changing that makes a document dynamic, but rather its potential to.

NeoTex takes an approach at document design that allows to create documents with both paradigms, with the added restriction that any dynamic document can be transformed into its static equivalent.

Equivalent in this regard means that no information is lost on the conversion. Consider the following examples:

A list that can sort by some parameter:

A graph that can show or stop showing certain data.

A carousel of images.



With this appraoch, allthough the experience of the document changes, we can ___ that the contents are the same.

## Specifications
The whole language is divided in containers, first there are the preamble and body containers. The former stores all the metadata of the document, the latter is the documnet istself.

The preablme stores information about the document, and the compailer that it targets, so it stores information shuch as Version, DocumentType, and so on.