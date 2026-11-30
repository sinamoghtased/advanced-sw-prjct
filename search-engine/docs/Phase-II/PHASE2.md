# Cyberminer — Interim Project II

**CS/SE 6362 · Advanced Software Architecture and Design · Fall 2026 · UT Dallas**

**Team:** Yasin Sazid · Alessandro Botta · Sina Moghtased

**Project plan:** [Interim Project II](Cyberminer_Interim_II_Project_Plan.pdf)

**Status:** Interim II requirements and design. The [project plan, §2.2](Cyberminer_Interim_II_Project_Plan.pdf) records which features the team reported as complete, partial, or planned at the interim.

## 1. Overview

Cyberminer uses the Quickdex KWIC engine to index web-page descriptions with their URLs. Users enter keywords on the Search page and open matching pages from the results. The Indexer shows the input, the circular shifts, the filtered shifts, and the alphabetized index.

## 2. Functional requirements

| ID | Requirement |
| --- | --- |
| FR001 | The system shall accept lines of text typed or pasted into a website text box. |
| FR002 | &emsp;↳ *FR001* · The system shall accept Unicode text and preserve each word's characters. |
| FR003 | &emsp;↳ *FR001* · The system shall accept between 1 and 10,000 characters of nonblank input. |
| FR004 | The system shall generate all circular shifts of each input line. |
| FR018 | &emsp;↳ *FR004* · The system shall exclude shifts that start with a noise word, including `a`, `the`, and `of`, from the filtered output and the alphabetized index. |
| FR006 | &emsp;↳ *FR004* · The system shall display the filtered shifts in ascending alphabetical order, ignoring case. |
| FR007 | The Indexer shall show four areas: input, raw shifts in generation order, shifts after noise-word filtering, and the alphabetized index. |
| FR005 | &emsp;↳ *FR007* · The system shall display circular shifts in generation order alongside the alphabetized index. |
| FR013 | &emsp;↳ *FR007* · The system shall update the displayed results after each line, retaining results from earlier lines. |
| FR019 | Cyberminer shall use the KWIC engine to maintain a searchable collection of URLs and their descriptions. |
| FR020 | &emsp;↳ *FR019* · The system shall validate each URL and require a nonblank description before adding a page to the searchable collection. |
| FR021 | &emsp;↳ *FR019* · Build mode shall create the initial index from the supplied page list. |
| FR022 | &emsp;↳ *FR019* · Grow mode shall add pages to the existing index and preserve earlier entries. |
| FR023 | &emsp;↳ *FR019* · An administrator shall be able to delete an outdated URL together with its description and associated KWIC shifts. |
| FR024 | &emsp;&emsp;↳ *FR023* · The system shall ask the administrator to confirm deletion. If the administrator cancels, the page shall remain in the index. |
| FR014 | The system shall retrieve URLs by matching query keywords against word prefixes in the indexed descriptions. |
| FR025 | &emsp;↳ *FR014* · Users shall be able to select OR (default), AND, or NOT as the search mode. |
| FR026 | &emsp;↳ *FR014* · Users shall be able to enable and use case-sensitive matching. |
| FR027 | &emsp;↳ *FR014* · The user shall be able to specify which symbols to ignore when matching queries to descriptions. |
| FR016 | &emsp;↳ *FR014* · The system shall suggest completions of the search while the user types. |
| FR028 | &emsp;&emsp;↳ *FR016* · While suggesting completions, the system shall offer corrections for mistyped keywords using words in the index. |
| FR029 | &emsp;↳ *FR014* · Cyberminer shall search the local index and all enabled online sources concurrently. Online sources shall be disabled by default. |
| FR015 | The Search page shall display matching entries in the selected order. |
| FR030 | &emsp;↳ *FR015* · Users shall sort results alphabetically, by most clicks or by highest bid per URL. |
| FR031 | &emsp;↳ *FR015* · The user shall be able to set the number of results per page. |
| FR032 | &emsp;↳ *FR015* · Selecting a result URL shall open the corresponding website. |
| FR033 | &emsp;↳ *FR015* · Users shall be able to navigate between pages of search results. |
| FR017 | The system shall support plain-text and CSV export through its API and command-line interface. |

**Legend:** On the FR002 row, `↳ FR001` means FR002 adds detail to FR001.

FR008–FR012 are listed in Section 4.2.

### Input and search rules

- The initial page list comes from `corpus.txt`. Additional records come from the Indexer. At search time, Grow mode (FR022) adds eligible pages from enabled online sources to the shared index.
- A searchable record consists of a URL and a nonblank description. Cyberminer accepts HTTP and HTTPS URLs. The host follows the grammar `host = identifier ("." identifier)* "." suffix`, where each identifier contains one or more ASCII letters or digits and the suffix is `edu`, `com`, `org`, or `net`. Scheme and host matching is case-insensitive. URLs may include subdomains, a path, a query, and a fragment, as in `https://en.wikipedia.org/wiki/Software_architecture`. Site eligibility is determined by the domain suffix, so addresses ending in `.gov`, `.mil`, or a country-code suffix such as `.it` are excluded.
- In the Indexer, whitespace separates words. A leading URL, or otherwise a trailing URL, is stored separately from the words to be shifted. Plain text can be used for a standalone KWIC submission. Blank and URL-only lines are skipped. A submission with no indexed words is rejected. The FR003 limit applies to each manual Indexer submission and counts Unicode code points, including whitespace.
- Indexed words retain their case and punctuation. Displayed shifts normalize whitespace. Each shift of a searchable description retains its source URL. Duplicate words and lines are retained. A line with `n` words after URL extraction produces `n` raw shifts. Equal case-insensitive sort keys retain generation order.
- For the description `the blue sky`, the raw view shows `the blue sky`, `blue sky the`, and `sky the blue`. The alphabetized index contains `blue sky the` and `sky the blue`, each with the source URL.
- Search treats repeated query terms as one term. For a query of `software architecture`, OR returns pages described as either `software architecture` or `software testing`. AND returns only the former. Changing the result order preserves the set of matching URLs.

## 3. Non-functional requirements

| ID | Quality | Requirement |
| --- | --- | --- |
| NFR001 | Understandability | The system shall document each component's responsibility, public operations, and place in the processing flow. |
| NFR002 | Portability | The system shall work across operating systems and web browsers. |
| NFR003 | Enhanceability | The system shall support new features through documented component interfaces. |
| NFR004 | Reusability | The KWIC engine shall be reusable independently of the web interface. |
| NFR005 | Performance | The system shall generate and display results quickly. |
| NFR006 | Usability | The system shall be easy for a first-time user to operate. |
| NFR007 | Responsiveness | The system shall display processing status within 1 second of submission and update the index during processing. |
| NFR008 | Adaptability | Changes shall remain localized to the affected components. |
| NFR014 | Configurability | Users shall be able to change search preferences directly in the web interface. |

## 4. Traceability to refined requirements

### 4.1 NFRs to more specific NFRs

| Parent | Refined ID | Requirement |
| --- | --- | --- |
| NFR002 | NFR009 | The system shall support Chrome and Firefox on Windows, macOS, and Linux. |
| NFR005 | NFR010 | The Indexer shall display complete results within 3 seconds for supported input under a stable network connection. |
| NFR006 | NFR011 | A first-time user shall complete a submission and understand the results within 5 minutes without a separate manual. |
| NFR004 | NFR012 | The KWIC engine shall run without browser or HTTP services. |
| NFR008 | NFR013 | The sorting implementation shall be replaceable without changing other components or its public interface. |

### 4.2 NFRs to additional FRs

| Parent | Derived ID | Functional requirement |
| --- | --- | --- |
| NFR001, NFR006 | FR008 | The Indexer shall label the input, circular-shift, filtered-shift, and alphabetized-output areas. |
| NFR006 | FR009 | The system shall provide on-page instructions. |
| NFR006 | FR010 | The Indexer shall allow users to copy the circular shifts and the alphabetized output. |
| NFR007 | FR011 | The system shall display a processing status. |
| NFR006, NFR007 | FR012 | The system shall report input or processing errors and allow the user to retry. |

For FR009, users can also open the manual from the site navigation.

NFR014 is realized by FR025–FR027 and FR030–FR031.

### 4.3 Acceptance criteria for revised NFRs

| NFR | Acceptance check |
| --- | --- |
| NFR001 | Inspect every component for a stated responsibility and every public operation for a descriptive name, parameters, and return values. Confirm that the processing diagram shows all component interactions. |
| NFR003 | Trace a change to the noise-word filter from shift generation to the alphabetized index. Verify ordering, source URLs, and incremental updates against the documented interfaces. |
| NFR007 | On localhost with slow motion disabled, submit 100 copies of `alpha beta gamma delta epsilon zeta eta theta iota kappa`, separated by newlines (5,699 code points, no trailing newline). Record the browser and machine. Verify visible status within 1 second, one server update per processed line, and intermediate browser results. Record server delivery and browser display separately; browser updates may combine lines. |
| NFR014 | Run the same query before and after changing each search setting through the web interface. Check membership for mode, case, and symbol settings, order for the ranking setting, and the number of visible results for page size. |

## 5. Architectural style and components

Cyberminer uses a layered client–server architecture. In the MVC view, the web application presents the Search and Indexer pages. `EngineServer` handles HTTP requests and delegates domain operations to `MasterControl`. The model holds the page records, the KWIC index and the statistics used to rank results. Inside the engine, abstract data types (ADTs) encapsulate storage, circular shifting, filtering, sorting and output.

The Software Architecture Specification (SAS) identifiers below are used in the traceability tables in Section 9.

| ID | Component | Responsibility |
| --- | --- | --- |
| SAS001 | `InputMedium` | Accept user text. |
| SAS002 | `LineStorage` | Store lines and hide their representation. |
| SAS003 | `MasterControl` | Coordinate indexing, search, and page deletion. |
| SAS004 | `Input` | Read, validate, and store input. |
| SAS005 | `CircularShift` | Generate each line's circular shifts. |
| SAS006 | `Alphabetizer` | Sort circular shifts alphabetically. |
| SAS007 | `Output` | Retrieve and display results. |
| SAS008 | `OutputMedium` | Present results to the user. |
| SAS009 | `SearchEngine` | Match query terms, rank results, and suggest completions. |
| SAS010 | `NoiseFilter` | Exclude shifts that begin with a noise word. |
| SAS011 | `PageStats` | Track clicks and bids for each URL. |
| SAS012 | `EngineServer` | Expose the HTTP API and delegate requests to MasterControl. |
| SAS013 | Web application | Display the Search and Indexer pages, send requests, and refresh the view when the index changes. |

`Alphabetizer` sorts the shifts produced for a line. `MergedLines` merges the sorted shifts into the existing index. Both operations appear in the KWIC and class diagrams in Section 8.1. [KWIC components](https://docs.google.com/presentation/d/17x4yjntwRoPVzqamNmuhgzoybcScvJcF5KkOZ-RYQN4/edit#slide=id.qd_final_11) · [Cyberminer components](https://docs.google.com/presentation/d/17x4yjntwRoPVzqamNmuhgzoybcScvJcF5KkOZ-RYQN4/edit#slide=id.cyb_phase2_components_sas)

## 8. Architecture and behavioral diagrams

### 8.1 Architecture views and class diagram

**System architecture.** The web view sends HTTP requests to the engine controller and renders the returned data. The controller calls the domain model.

![Layered MVC showing the web view, the HTTP controller and the domain model](figures/layered-mvc.png)

**API facade.** The web application reaches indexing, search, page management and export through the HTTP API. The facade returns JSON or a stream, depending on the operation.

![EngineServer exposing the HTTP API and delegating operations to the KWIC engine](figures/api-facade.png)

**Engine organization.** `MasterControl` coordinates domain operations. The participating ADTs handle input, maintain the index, produce output and retrieve or rank matches.

![EngineServer delegating to MasterControl and the domain components it coordinates](figures/engine-organization.png)

**KWIC ADTs.** The diagram shows the operations involved in generating and filtering shifts, sorting them and merging them into the index. It also shows how search accesses output and page statistics.

![KWIC ADTs and their operations, including NoiseFilter, Alphabetizer, MergedLines, SearchEngine and PageStats](figures/kwic-adts.png)

**Class diagram.** The three groups show the web application, HTTP API and domain model. The listener and change stream connect changes in the model to updates in the view.

![Cyberminer class diagram showing the web application, HTTP API, domain classes and update notifications](figures/class-diagram.png)

### 8.2 Use cases and functional requirements

![Search and browse results use cases, with an external search engine participating when online search is enabled](figures/use-cases-search.png)

![Index use cases for the operator, Indexer user, administrator and API or CLI client](figures/use-cases-index.png)

| Use case | Primary actor | Functional requirements |
| --- | --- | --- |
| Set search preferences | User | FR025–FR027 |
| Find pages by keyword | User | FR014, FR016, FR028; FR029 when online search is enabled |
| Sort results | User | FR015, FR030 |
| Browse result pages | User | FR031, FR033 |
| Open a result | User | FR032 |
| Build the initial index | Operator | FR004, FR018–FR021 |
| Add pages to the index | Indexer user | FR020, FR022 |
| Inspect and copy KWIC output | Indexer user | FR005–FR008, FR010, FR013, FR018 |
| Delete an outdated URL | Administrator | FR023–FR024 |
| Export KWIC output | API / CLI client | FR017 |

### 8.3 System sequence diagrams and functional requirements

| Scenario | Functional requirements |
| --- | --- |
| Search page descriptions | FR014–FR016, FR025–FR031 |
| Browse results and open a website | FR015, FR030–FR033 |

**Search page descriptions.** Cyberminer suggests completions or corrections as the user types. On submission, it returns ordered, paged results. The optional exchange with the online source takes place when online search is enabled. FR029 specifies that the enabled sources and the local index are searched concurrently.

![System sequence for typing a prefix, submitting keywords and settings, and receiving results with optional online search](figures/sequence-search.png)

**Browse results and open a website.** The user chooses an order and page size and can request another results page. Selecting a result makes the browser request the page from the destination website.

![System sequence for ordering and paging through results and opening a URL in the browser](figures/sequence-browse.png)

## 9. Traceability to architecture

### 9.1 Functional requirements to architecture

| FR | Architectural elements |
| --- | --- |
| FR001 | SAS001, SAS004 |
| FR002 | SAS002, SAS004 |
| FR003 | SAS004, SAS008 |
| FR004 | SAS002–003, SAS005 |
| FR005 | SAS005, SAS007–008 |
| FR006 | SAS006–008, SAS010 |
| FR007 | SAS001, SAS003, SAS007–008, SAS010, SAS013 |
| FR008 | SAS001, SAS008, SAS013 |
| FR009 | SAS001, SAS013 |
| FR010 | SAS008, SAS013 |
| FR011 | SAS001, SAS003, SAS008, SAS012–013 |
| FR012 | SAS001, SAS003, SAS008, SAS012–013 |
| FR013 | SAS003, SAS005–008, SAS012–013 |
| FR014 | SAS001, SAS007–009 |
| FR015 | SAS007–009, SAS011, SAS013 |
| FR016 | SAS001, SAS008–009 |
| FR017 | SAS007–008, SAS012 |
| FR018 | SAS005–007, SAS010 |
| FR019 | SAS002–003, SAS006, SAS009, SAS012 |
| FR020 | SAS004, SAS012 |
| FR021 | SAS001, SAS003–006, SAS012 |
| FR022 | SAS001, SAS003–006, SAS012–013 |
| FR023 | SAS003, SAS006–007, SAS011–012 |
| FR024 | SAS012–013 |
| FR025 | SAS009, SAS012–013 |
| FR026 | SAS009, SAS012–013 |
| FR027 | SAS009, SAS012–013 |
| FR028 | SAS009, SAS013 |
| FR029 | SAS009, SAS012–013 |
| FR030 | SAS009, SAS011–013 |
| FR031 | SAS012–013 |
| FR032 | SAS013 |
| FR033 | SAS012–013 |

### 9.2 Non-functional requirements to architecture

| NFR | Architectural elements |
| --- | --- |
| NFR001 | SAS001–009, SAS010–013 |
| NFR002, NFR009 | SAS001, SAS008, SAS013 |
| NFR003 | SAS003–007, SAS009, SAS010, SAS012 |
| NFR004, NFR012 | SAS002–006, SAS009–010 |
| NFR005, NFR010 | SAS002–008, SAS010, SAS012–013 |
| NFR006, NFR011 | SAS001, SAS008, SAS013 |
| NFR007 | SAS003, SAS007–008, SAS012–013 |
| NFR008 | SAS002, SAS004–006, SAS009–010 |
| NFR013 | SAS006 |
| NFR014 | SAS009, SAS012–013 |

### 9.3 Use cases to architecture

| Use case | Architectural elements |
| --- | --- |
| Set search preferences | SAS009, SAS012–013 |
| Find pages by keyword | SAS001, SAS007–009, SAS012–013 |
| Sort results | SAS007–009, SAS011–013 |
| Browse result pages | SAS012–013 |
| Open a result | SAS013 |
| Build the initial index | SAS001–006, SAS010, SAS012 |
| Add pages to the index | SAS001–006, SAS010, SAS012–013 |
| Inspect and copy KWIC output | SAS001, SAS003, SAS005–008, SAS010, SAS012–013 |
| Delete an outdated URL | SAS003, SAS006–007, SAS011–013 |
| Export KWIC output | SAS007–008, SAS012 |

Section 8.2 identifies the functional requirements for each use case. The table above maps the same ten use cases to the architectural components that support them. [Use cases to architecture](https://docs.google.com/presentation/d/17x4yjntwRoPVzqamNmuhgzoybcScvJcF5KkOZ-RYQN4/edit#slide=id.h6eb5a411abe601ad_1_13)
