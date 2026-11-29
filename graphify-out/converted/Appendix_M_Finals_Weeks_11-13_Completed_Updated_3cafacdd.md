<!-- converted from Appendix_M_Finals_Weeks_11-13_Completed_Updated.docx -->

CAPSTONE PROJECT PORTFOLIO (WEEKS 11–13) & APPENDIX M LOGS
Development and Evaluation of EcoStep: A Piezoelectric-Based Footstep Energy Harvesting and IoT Monitoring Platform Featuring Web Visualization
Course: PC 4114 – Capstone Project and Research 2 (1st Semester, AY 2026–2027)
Coverage Period: Weeks 11–13 (November 2, 2026 – November 20, 2026 (Week 14: Nov 23–27, 2026 Reserved for Finalizing, Documenting & Defense Prep))
Submitted To: [Capstone Adviser / Course Instructor] & [Project Adviser / Technical Mentor]
Team Profile & Portfolio Purpose
Following our Prelims (Weeks 1–6) and Midterms (Weeks 7–10) checkpoints, this Finals portfolio documents our team’s completion across Weeks 11–13 (November 2 – November 20, 2026) in two parallel tracks: (1) finalizing our complete empirical dataset (N = 384: 364 public users and 20 system administrators), executing data normalization and statistical analysis in jamovi for Chapter 2, and completing Chapters 1–3 of the manuscript, and (2) completing 100% of hardware casing and software modules through Prototype 3 (75%–100%) under Appendix M, leaving Week 14 (November 23 – November 27, 2026) for final documentation packaging and oral defense preparation.
| Team Member (Group 3) | Primary Role | Weeks 11–13 Focus Area |
| --- | --- | --- |
| Lord Jason G. Riveral | Project Manager & Hardware Lead | Fabrication and assembly of protective hardware casing for the dual-tile piezoelectric harvester and final end-to-end Prototype 3 hardware verification. |
| Merry Apple G. Edaño | Manuscript Lead & Software Developer | Overall software enhancements, minor bug resolution across modules, jamovi statistical verification, and Chapter 2 / Chapter 3 manuscript development. |
| Jerome M. Magdadaro | Hardware Assistant and Software Debugger | Minor bug fixing, hardware-to-cloud stress testing, threshold alert verification, and Prototype 3 end-to-end debugging. |
| Jhemarsh Lee Conde | E-Portfolio Manager | Compilation of Weeks 11–13 visual evidence, hardware casing photos, jamovi output logs, FGD records, and final E-Portfolio packaging. |
| Alyza G. Pitogo | Manuscript & Documentation Tasks | Final survey retrieval, dataset encoding and normalization for Chapter 2, Chapter 3 documentation formatting, and FGD minutes. |
| Francis Keith Banan | Hardware Logistics | Hardware casing materials sourcing, enclosure assembly support, and physical prototype readiness for Prototype 3 verification. |
At-a-Glance Master Timeline (Weeks 11–13 (+ Week 14 Defense Prep))
| Week & Dates | System Development Milestone | Research & Manuscript Milestone | Appendix M Stage |
| --- | --- | --- | --- |
| Week 11 Nov 2–6, 2026 | Overall software improvement (completing compliance exports & threshold alerts) and fabrication/fitting of protective hardware casing for the dual-tile PZT setup. | All survey responses collected; initiated Chapter 2 data compilation, data normalization, and statistical processing using jamovi. | Week 11 FGD & Sprint |
| Week 12 Nov 9–13, 2026 | Fixed remaining minor bugs across frontend and backend layers and verified hardware casing durability under step-load testing. | Developed and drafted Chapter 3 (System Design, Architecture & Implementation) and finalized Chapter 2 statistical tables. | Pre-Final Consolidation |
| Week 13 Nov 16–20, 2026 | Completed Prototype 3 full end-to-end verification across all 16 hardware and software modules (16.0 / 16 pts — 100.0%). | Synchronized Chapters 1–3 (Manuscript Draft 3) and secured Project Adviser endorsement for Final Oral Defense. | 3rd Prototype (100.0% — Passed) |
| Week 14 Nov 23–27, 2026 | System freeze, deployment verification, demo rehearsal & backup checks | Final manuscript binding/formatting, Appendix M/G compilation & defense slides | Finalizing & Defense Prep |


| SECTION 1 System Prototype Checking Logs Form & Official Module List |
| --- |
Per the CTU Capstone Project and Research Manual (Appendix M, page 47), the official numbered list of system modules is attached directly below so every module score (1.0 pt = Fully Implemented, 0.5 pt = Partially Implemented) is transparent and easy to verify across Prototype 1 (30–50%), Prototype 2 (51–74%), and Prototype 3 (75–100%).
1.1 Official List of System Modules & Core Pages (Total = 16 Modules)
| # | Module / Subsystem Name | Plain-English Purpose | P1 (Oct 2) | P2 (Oct 30) | P3 (Nov 20) |
| --- | --- | --- | --- | --- | --- |
| 1 | Dual-Tile Kinetic Harvesting & Power Conditioning Hardware | Parallel dual piezoelectric (PZT) floor tile array with protective hardware casing, full-wave bridge rectification, 2200uF shared storage capacitor, and 1M/680k voltage divider network. | 1.0 | 1.0 | 1.0 |
| 2 | ESP32 Embedded Sensing & Edge Telemetry Firmware | GPIO34 100-sample averaged ADC reading (150ms), 0.3V diode drop correction, E=0.5*C*V^2 Joule-to-mWh conversion, >1.5V spike rejection, baseline drift compensation, 15mV step detection, NTP sync, 10s delta batching, and 10-reading offline buffer. | 1.0 | 1.0 | 1.0 |
| 3 | BLE Provisioning & Cloud IoT Ingestion Module | 3-stage Web Bluetooth (BLE) Wi-Fi credential provisioning with flash storage, live BLE step notifications, HTTPS REST ingestion (/api/iot/readings), and MongoDB Double current type handling. | 1.0 | 1.0 | 1.0 |
| 4 | Energy Calculation & Aggregation Engine | Server-side mWh and footstep delta validation, cumulative power/energy aggregation (EnergyService), and device equivalency computation. | 0.5 | 1.0 | 1.0 |
| 5 | Central Telemetry Dashboard Module | Public landing view (EcoStepMat SVG), central monitoring interface (HeroPowerCard), real-time visualizations, and environmental impact counters. | 1.0 | 1.0 | 1.0 |
| 6 | Authentication, RBAC & Immutable Audit Log Module | JWT bearer token and access-code authentication, role separation (SYSTEM_ADMIN vs. SUPER_ADMIN), administrator user management, and audit trails (/api/audit). | 1.0 | 1.0 | 1.0 |
| 7 | Historical Analytics & Trends Module | Multi-interval time-series aggregation (AnalyticsService), historical date-range telemetry queries, and peak kinetic generation analytics. | 0.5 | 1.0 | 1.0 |
| 8 | Milestones & Goal Tracking Module | Monthly and weekly kinetic energy goal configuration, dynamic progress tracking, smartphone charge equivalents, and target-locking enforcement. | 0.0 | 0.5 | 1.0 |
| 9 | EcoGuide AI Companion Module | Docked conversational science assistant (/api/chat), dual-provider automatic failover (Gemini to Groq), KaTeX mathematical formula rendering, and scope guardrails. | 0.0 | 0.5 | 1.0 |
| 10 | Sensor Management & Hardware Diagnostics Module | ESP32 device registration, x-api-key generation, live heartbeat/signal quality tracking, and piezoelectric tile step-calibration diagnostic testing (/api/diagnostics). | 0.0 | 0.5 | 1.0 |
| 11 | Compliance Reporting & Export Module | Automated generation and binary streaming of formatted PDF and multi-sheet Excel energy compliance reports (/api/reports). | 0.0 | 0.0 | 1.0 |
| 12 | Alerting & Threshold Monitoring Module | Automated system threshold detection (voltage spikes, sensor heartbeat loss) and administrative alert acknowledgment workflows (/api/alerts). | 0.0 | 0.0 | 1.0 |
| 13 | ECommunity Q&A & Reviews Module | Public campus Q&A and feedback board for tile issues, reviews, and feature ideas with keyword search, voting, filtering, and official administrator responses. | 0.0 | 0.5 | 1.0 |
| 14 | Talk to Admin (Visitor Inbox) Module | Direct visitor-to-administrator messaging channel integrated inside the EcoGuide panel, enabling public users to send concerns and administrators to manage inquiries via the Visitor Inbox. | 0.0 | 0.5 | 1.0 |
| 15 | Tile Performance Diagnostics Improvement Module | Enhanced hardware health interface featuring a composite 100-point Tile Health Overview score, interactive Power Path breakdown, Step Test runner, Wear Over Time tracking, and troubleshooting checklists. | 0.0 | 0.5 | 1.0 |
| 16 | Public User Nickname & Guest Identity Module | Account-free guest session identity system assigning recognizable public nicknames (e.g., SparkPacer-345, LeafyTrail-571) for ECommunity posts, report attribution, and interactive participation without requiring login. | 0.0 | 0.5 | 1.0 |
| TOTAL | Running Score / 16 Modules (%) | P1: 5 Full + 2 Partial \| P2: 7 Full + 7 Partial \| P3: 16 Full + 0 Partial | 6.0 (37.5%) | 10.5 (65.6%) | 16.0 (100.0%) |


1.2 Capstone Project System Prototype Checking Logs Form (Appendix M)
| Form Header Field | Project Details |
| --- | --- |
| Capstone Project Title | Development and Evaluation of EcoStep: A Piezoelectric-Based Footstep Energy Harvesting and IoT Monitoring Platform Featuring Web Visualization |
| Names of Proponents | Lord Jason G. Riveral, Merry Apple G. Edaño, Jerome M. Magdadaro, Jhemarsh Lee Conde, Alyza G. Pitogo, Francis Keith Banan |
| Total # of Modules | 16 Official Modules (attached in Section 1.1) \| Noted by Project Adviser: Kenneth Roi P. Novabos \| Approved by Subject Adviser: Iris L. Gulbe, Ph.D. |

| Third Prototype + Manuscript Draft 3 | 75% – 100% of the modules/pages are fully implemented or running | 75% – 100% of the modules/pages are fully implemented or running | checking within: Week 13 (Nov 16–20, 2026) |
| --- | --- | --- | --- |
| Date and Time of Consultation | November 20, 2026 (Week 13 Checkpoint) | Remarks: | Remarks: |
| # of Modules Fully Implemented (1 pt each) | 16 Modules | Remarks: | Remarks: |
| # of Modules Partially-Implemented (0.5 pt each) | 0 Modules | Remarks: | Remarks: |
| Running Score | 16.0 / 16 pts | Remarks: | Remarks: |
| Percentage | 100.0% | Remarks: | Remarks: |

Proj. Manager's Signature: ____________________     Proj. Adviser's Signature: ____________________

1.3 Project Adviser Endorsement for Final Oral Defense (Appendix M, Page 50)
| Certification Statement This is to certify that I have been regularly consulted by my advisees; have reviewed their system output as well as the required manuscript of the above stated study. As their Project Adviser, I therefore submit them ready for Final Oral Defense following Week 14 finalization and defense preparation (November 23–27, 2026) as their third prototype is within the required percentage as scheduled on [Final Oral Defense Date(s), 2026]. |
| --- |

| _____________________________________________ KENNETH ROI P. NOVABOS, LPT Project Adviser Date: November 27, 2026 |
| --- |

| SECTION 2 Week 11: Progress Report, Portfolio Summary & FGD Deliverables (Nov 2 – Nov 6, 2026) |
| --- |
2.1 Integrated Progress Report (Week 11)
Following the Midterm prototype check on October 30, 2026, Week 11 (November 2 – November 6, 2026) focused on two primary objectives: (1) executing overall software enhancements across reporting, alerting, and user views while fabricating and fitting protective hardware casing for the dual-tile piezoelectric setup, and (2) completing full survey collection and starting Chapter 2 data compilation, data normalization, and statistical analysis using jamovi.
| Period | Completed Work (Plain English) | Concrete Output / Proof | Status |
| --- | --- | --- | --- |
| Week 11 Nov 2–6 | • Executed overall software improvements across frontend visualizations, PDF/Excel export formatting, and threshold alerting workflows. • Fabricated and fitted protective hardware casing around the dual-tile piezoelectric floor harvester and electronics. • Completed full survey retrieval across all respondents; began Chapter 2 data compilation, data normalization, and statistical computation using jamovi. | Cased dual-tile hardware prototype; improved web application build; normalized survey dataset and jamovi statistical outputs. | Completed |

2.2 Week 11 Portfolio Summary & Measurable Outcomes
| Indicator / Track | Week 11 Target | Actual Result Achieved | Why It Matters |
| --- | --- | --- | --- |
| Overall Software Improvement | Enhance UI polish, compliance exports, and threshold alert workflows. | Implemented system-wide UI refinements and finalized PDF/Excel reporting and threshold alert logic. | Elevates user experience and completes all 16 functional modules ahead of final testing. |
| Hardware Protective Casing | Construct and install protective enclosure for the dual-tile PZT harvester. | Built and fitted durable hardware casing securing the parallel PZT tiles, bridge rectifiers, and ESP32 assembly. | Protects internal wiring and capacitor circuitry during repeated footstep testing and defense demos. |
| Survey Completion & Data Normalization | Retrieve remaining public surveys and normalize dataset for analysis. | Collected 100% of target survey responses and performed data cleaning and normalization. | Ensures complete, accurate, and bias-free empirical records for Chapter 2 evaluation. |
| Statistical Analysis via jamovi | Compute descriptive and inferential statistics for Chapter 2 tables. | Processed normalized public and administrator survey datasets in jamovi (weighted means, SD, reliability). | Provides rigorous, verifiable statistical evidence supporting system acceptability and usability. |
2.3 Focus Group Discussions (FGD) Deliverables — Week 11
| FGD Record Field | Details |
| --- | --- |
| Date / Time & Venue | November 6, 2026 (2:00 PM – 3:30 PM) \| CTU Daanbantayan IT Consultation Room |
| Participants | Kenneth Roi P. Novabos (Project Adviser); Lord Jason G. Riveral, Merry Apple G. Edaño, Jerome M. Magdadaro, Jhemarsh Lee Conde, Alyza G. Pitogo, Francis Keith Banan |
| FGD Agenda | 1. Inspection of hardware protective casing and overall post-Midterm software improvements. 2. Verification of complete survey retrieval, data normalization procedures, and jamovi statistical outputs. 3. Planning Week 12 minor bug fixes and Chapter 3 manuscript development. |

Key FGD Discussion Summary:
1. Hardware Casing & Software Polish: Verified that the newly constructed hardware casing protects the dual-tile piezoelectric assembly and ESP32 circuitry while maintaining consistent step-triggering sensitivity.
2. Survey Completion & jamovi Statistics: Confirmed 100% collection of public and administrator questionnaires; reviewed normalized dataset structure and jamovi statistical outputs for Chapter 2.
3. Chapter 3 & Bug-Fix Roadmap: Assigned Week 12 tasks to resolve remaining minor edge-case bugs in software and complete Chapter 3 (System Design and Implementation).
| # | FGD Decision / Action Item | Responsible Member | Target Date | Status |
| --- | --- | --- | --- | --- |
| 1 | Resolve remaining minor UI and API edge-case bugs across all 16 modules. | Merry Apple G. Edaño & Jerome M. Magdadaro | November 13, 2026 | Completed |
| 2 | Draft and finalize Chapter 3 (System Architecture, Design, and Implementation) and Chapter 2 tables. | Merry Apple G. Edaño & Alyza G. Pitogo | November 13, 2026 | Completed |
| 3 | Conduct final step-load durability checks on hardware casing and archive Week 11–12 documentation. | Lord Jason G. Riveral, Jhemarsh Lee Conde & Francis Keith Banan | November 13, 2026 | Completed |

| _________________________________ JHEMARSH LEE CONDE Documentation Lead / FGD Recorder Date: November 6, 2026 | _________________________________ KENNETH ROI P. NOVABOS, LPT Project Adviser Date: November 6, 2026 |
| --- | --- |

2.4 Documentation & Visual Evidence (Week 11)
Fig. 1 Compiled Jamovi Statistics
Fig. 2  Data compilation and normalization spreadsheet of collected public and admin surveys (Week 11)
Fig. 3 Overall software improvements across compliance reporting and threshold alert modules (Week 11)
| SECTION 3 Weeks 12–13: Weekly Breakdown of System & Manuscript Outputs (Nov 9 – Nov 20, 2026) |
| --- |
3.1 Week 12 Outputs (November 9 – November 13, 2026)
During Week 12 (November 9 – November 13, 2026), the team focused on fixing remaining minor bugs across the software application, verifying hardware casing operation, and developing Chapter 3 of the capstone manuscript.
| Track | Weekly Deliverable / Output | Plain-English Impact & Proof |
| --- | --- | --- |
| System | Minor Bug Fixes & Frontend/Backend Stability Polish | Resolved minor UI state, form validation, and chart rendering bugs identified during post-Midterm testing across web views. |
| System | Hardware Casing & End-to-End Telemetry Verification | Verified uninterrupted step detection, BLE provisioning, and 10-second Render delta uploads inside the enclosed hardware casing. |
| System (Security) | RBAC, API Key & Audit Trail Verification | Confirmed JWT role isolation, x-api-key sensor authentication, and immutable audit log entries across administrative actions. |
| Research & MS | Chapter 3 Development & Chapter 2 Statistical Integration | Drafted and structured Chapter 3 (System Architecture, Hardware/Software Design, and Implementation) alongside finalized jamovi statistical tables in Chapter 2. |
| System | Completion & Deployment of Modules 13–16 (ECommunity, Talk to Admin, Diagnostics Improvement, Public User Nickname) | Completed and deployed all four modules initiated in Week 10, bringing total system completion to 16 / 16 modules (100.0%) ahead of Week 13 Finals verification. |

3.2 Week 13 Outputs (November 16 – November 20, 2026) — Prototype 3 Milestone
Week 13 (November 16 – November 20, 2026) marked the Third Prototype & Manuscript Draft 3 checkpoint (75%–100% target). The team achieved 100.0% prototype completion (16.0 / 16 pts) across all hardware and software modules, synchronized Chapters 1–3 of the manuscript, and secured Project Adviser endorsement for Final Oral Defense.
| Track | Weekly Deliverable / Output | Plain-English Impact & Proof |
| --- | --- | --- |
| System | 3rd Prototype (Finals) Full Verification — 100.0% (16.0 / 16 pts) | Demonstrated and verified all 16 hardware, firmware, and software modules running end-to-end with zero critical defects. |
| System | Automated SOP Hardware-to-Software Verification | Completed final automated verification of voltage measurement accuracy, step-threshold triggering, offline buffer recovery, and PDF/Excel report exports. |
| Research & MS | Manuscript Draft 3 Synchronization & Defense Endorsement | Synchronized Chapters 1–3 with final jamovi results and updated diagrams, updated the E-Portfolio, and obtained Project Adviser endorsement for Final Oral Defense. |

3.3 Week 14 Transition Plan (November 23 – November 27, 2026)
| Week 14 Reserved Schedule (November 23 – November 27, 2026) Following Prototype 3 sign-off in Week 13, Week 14 (November 23 – November 27, 2026) is dedicated exclusively to finalizing system deployment checks, compiling complete hardbound/digital manuscript and Appendix M/G documentation, and conducting Final Oral Defense rehearsals. |
| --- |

3.4 Documentation & Visual Evidence (Weeks 12–13)

Fig. 4 Synchronized Chapters 1–3 manuscript draft and final E-Portfolio completion log
Fig. 5 Manuscript update and final development
| SECTION 4 Consolidated Finals Portfolio Completion Sign-Off (Weeks 11–13) |
| --- |

| Authenticity & Verification Statement All weekly accomplishment logs, Appendix M module checks, Focus Group Discussion records, research milestones, and software deliverables documented in this Weeks 11–13 (Finals) portfolio represent the authentic work of Group 3 under PC 4114 (Capstone Project and Research 2) for the First Semester of Academic Year 2026–2027. |
| --- |

| _________________________________ LORD JASON G. RIVERAL Project Manager Date: November 20, 2026 | _________________________________ KENNETH ROI P. NOVABOS, LPT Capstone Project Adviser (Technical Mentor) Date: November 20, 2026 |
| --- | --- |

| _________________________________ IRIS L. GULBE, Co. Eng., MSIT, LPT, Ph.D Capstone Adviser / PC 4114 Course Instructor Date: November 20, 2026 |
| --- |
