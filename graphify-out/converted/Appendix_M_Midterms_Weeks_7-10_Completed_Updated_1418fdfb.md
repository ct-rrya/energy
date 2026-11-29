<!-- converted from Appendix_M_Midterms_Weeks_7-10_Completed_Updated.docx -->

CAPSTONE PROJECT PORTFOLIO (WEEKS 7–10) & APPENDIX M LOGS
Development and Evaluation of EcoStep: A Piezoelectric-Based Footstep Energy Harvesting and IoT Monitoring Platform Featuring Web Visualization
Course: PC 4114 – Capstone Project and Research 2 (1st Semester, AY 2026–2027)
Coverage Period: Weeks 7–10 (October 5, 2026 – October 30, 2026, Post-Prelims Sprint through Second Prototype / Midterm Checkpoint)
Submitted To: Iris L. Gulbe, Ph.D & Kenneth Roi P. Novabos
Team Profile & Portfolio Purpose
Following our Prelims Checkpoint (Weeks 1–6, Aug 24 – Oct 2, 2026), this Midterms portfolio documents our team’s progress across Weeks 7–10 (October 5 – October 30, 2026) in two parallel tracks: (1) executing live system demonstrations and field survey data collection across public users (target N = 364) and system administrators (N = 20), and (2) completing sprint development of the EcoGuide AI chatbot, administrative modules, and end-to-end hardware-software integration through Prototype 2 (51%–74%) under the official Appendix M format.
| Team Member (Group 3) | Primary Role | Weeks 7–10 Focus Area |
| --- | --- | --- |
| Lord Jason G. Riveral | Project Manager & Hardware Lead | Hardware-software integration, first technical bench testing of dual-tile PZT harvester, and live demo setup for public and admin surveys. |
| Merry Apple G. Edaño | Manuscript Lead & Software Developer | Sprint development of EcoGuide AI chatbot and administrative modules (diagnostics, reporting), bug fixes from technical testing, and survey tallying. |
| Jerome M. Magdadaro | Hardware Assistant and Software Debugger | End-to-end hardware-to-cloud telemetry debugging, technical testing verification, and live prototype troubleshooting during survey demos. |
| Jhemarsh Lee Conde | E-Portfolio Manager | Documentation of Weeks 7–10 technical testing, public/admin survey rollouts, FGD logs, and E-Portfolio updates. |
| Alyza G. Pitogo | Manuscript & Documentation Tasks | Distribution and collection of public user and administrator survey questionnaires, respondent tracking, and Chapter 2 data encoding. |
| Francis Keith Banan | Hardware Logistics | Physical transport, power/network setup, and on-site demo facilitation for public user and administrator survey sessions. |
At-a-Glance Master Timeline (Weeks 7–10)
| Week & Dates | System Development Milestone | Research & Manuscript Milestone | Appendix M Stage |
| --- | --- | --- | --- |
| Week 7 Oct 5–9, 2026 | Sprint development of EcoGuide AI chatbot (/api/chat) and administrative functions; completed full hardware-software integration and first technical testing with minimal errors. | Prepared live demo protocols and finalized survey packets following successful technical verification. | Post-Prelim Sprint |
| Week 8 Oct 12–16, 2026 | Maintained live dual-tile harvester and public dashboard telemetry during field demonstrations. | Conducted live system demonstrations and deployed evaluation surveys for public users. | Weeks 7–8 FGD Review |
| Week 9 Oct 19–23, 2026 | Operated administrative diagnostics, sensor management, and compliance reporting features for admin evaluation. | Conducted targeted system demonstrations and deployed evaluation surveys for system administrators. | Midterm Integration |
| Week 10 Oct 26–30, 2026 | Verified 2nd Prototype readiness (10.5 / 16 pts — 65.6%) and resolved minor issues logged during field demos. Added 4 new modules (Modules 13–16: ECommunity, Talk to Admin, Tile Performance Diagnostics Improvement, and Public User Nickname) as partially implemented (0.5 pt each) for completion in Week 12. | Collected completed administrator surveys and continued public user survey distribution to meet respondent quota. | 2nd Prototype (65.6% — Passed) |


| SECTION 1 System Prototype Checking Logs Form & Official Module List |
| --- |
Per the CTU Capstone Project and Research Manual (Appendix M, page 47), the official numbered list of system modules is attached directly below so every module score (1.0 pt = Fully Implemented, 0.5 pt = Partially Implemented) is transparent and easy to verify across Prototype 1 (30–50%), Prototype 2 (51–74%), and Prototype 3 (75–100%).
1.1 Official List of System Modules & Core Pages (Total = 16 Modules)
| # | Module / Subsystem Name | Plain-English Purpose | P1 (Oct 2) | P2 (Oct 30) | P3 (Nov 20) |
| --- | --- | --- | --- | --- | --- |
| 1 | Dual-Tile Kinetic Harvesting & Power Conditioning Hardware | Parallel dual piezoelectric (PZT) floor tile array, full-wave bridge rectification, 2200uF shared storage capacitor, and 1M/680k voltage divider network. | 1.0 | 1.0 | 1.0 |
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

| Second Prototype + Manuscript Draft 2 | 51% – 74% of the modules/pages are fully implemented or running | 51% – 74% of the modules/pages are fully implemented or running | checking within: Week 10 (Oct 26–30, 2026) |
| --- | --- | --- | --- |
| Date and Time of Consultation | October 30, 2026 (Week 10 Checkpoint) | Remarks: | Remarks: |
| # of Modules Fully Implemented (1 pt each) | 7 Modules | Remarks: | Remarks: |
| # of Modules Partially-Implemented (0.5 pt each) | 7 Modules | Remarks: | Remarks: |
| Running Score | 10.5 / 16 pts | Remarks: | Remarks: |
| Percentage | 65.6% | Remarks: | Remarks: |

Proj. Manager's Signature: ____________________     Proj. Adviser's Signature: ____________________

2.1 Integrated Progress Report (Weeks 7–8)
Following the Prelims prototype check on October 2, 2026, Weeks 7 and 8 (October 5 – October 16, 2026) focused on two main objectives: (1) sprint development of the EcoGuide AI chatbot and administrative functions alongside end-to-end hardware-software integration and first technical testing, and (2) conducting live prototype demonstrations and launching field surveys for public users.
| Period | Completed Work (Plain English) | Concrete Output / Proof | Status |
| --- | --- | --- | --- |
| Week 7 Oct 5–9 | • Executed sprint development of the EcoGuide AI Companion chatbot (/api/chat) and core administrative management functions. • Completed full end-to-end hardware-to-software integration connecting the dual-tile ESP32 harvester to the live NestJS/MongoDB backend and React dashboard. • Conducted the first end-to-end technical testing across hardware, firmware, and web layers, recording minimal errors. | Deployed EcoGuide chatbot & admin features; end-to-end technical test log with minimal errors. | Completed |
| Week 8 Oct 12–16 | • Conducted live interactive demonstrations of the dual-tile piezoelectric floor mat and real-time public web dashboard. • Deployed and initiated evaluation survey distribution for public user respondents. • Recorded Week 7–8 technical testing and public survey rollout evidence in the E-Portfolio. | Public user demo documentation; active public survey responses; updated E-Portfolio entries. | Completed |

2.2 Weeks 7–8 Portfolio Summary & Measurable Outcomes
| Indicator / Track | Week 7–8 Target | Actual Result Achieved | Why It Matters |
| --- | --- | --- | --- |
| Chatbot & Admin Sprint Development | Complete EcoGuide AI chatbot and admin functional modules. | Developed and integrated EcoGuide AI assistant and administrative management/diagnostic controls. | Completes interactive user guidance and admin oversight ahead of field evaluations. |
| Hardware–Software Integration & Technical Testing | Verify end-to-end telemetry from dual-tile PZT setup to cloud dashboard. | Accomplished first full technical testing across hardware, ESP32, Render API, and UI with minimal errors. | Confirms system stability and telemetry accuracy before exposing the prototype to respondents. |
| Public User Demo & Survey Deployment | Demonstrate live footstep harvesting and deploy public user survey. | Executed live tile-stepping demonstrations and initiated public user survey collection in Week 8. | Generates empirical ISO/IEC 25010 usability and acceptability data from target end users. |
| E-Portfolio & Documentation Tracking | Record sprint outputs, technical test results, and survey kickoff. | Logged Week 7 technical test findings and Week 8 public demo documentation in the E-Portfolio. | Maintains an auditable trail of development and field deployment milestones. |
2.3 Focus Group Discussions (FGD) Deliverables — Weeks 7–8
| FGD Record Field | Details |
| --- | --- |
| Date / Time & Venue | October 16, 2026 (2:00 PM – 3:30 PM) \| CTU Daanbantayan IT Consultation Room |
| Participants | Kenneth Roi P. Novabos (Project Adviser); Lord Jason G. Riveral, Merry Apple G. Edaño, Jerome M. Magdadaro, Jhemarsh Lee Conde, Alyza G. Pitogo, Francis Keith Banan |
| FGD Agenda | 1. Review of Week 7 hardware-software integration and first technical testing results (minimal errors). 2. Evaluation of Week 8 public user prototype demonstrations and initial survey response turnout. 3. Scheduling Week 9 administrator prototype demonstrations and survey deployment. |

Key FGD Discussion Summary:
1. First Technical Testing Results: Confirmed that full integration between the dual-tile ESP32 harvester, Render backend, and web dashboard passed initial technical testing with minimal errors, validating step detection and real-time telemetry updates.
2. Public User Survey Rollout: Reviewed Week 8 live demo sessions for public users; noted strong engagement during physical tile testing while identifying the need for extended collection to reach full respondent quota.
3. Administrator Evaluation Plan: Scheduled dedicated system demonstrations and survey deployment for IT/system administrators in Week 9 focusing on diagnostics, reporting, and role-based controls.
| # | FGD Decision / Action Item | Responsible Member | Target Date | Status |
| --- | --- | --- | --- | --- |
| 1 | Conduct live prototype demonstrations and deploy evaluation surveys for system administrators. | Merry Apple G. Edaño & Lord Jason G. Riveral | October 23, 2026 | Completed |
| 2 | Resolve minor UI/latency items observed during Week 7 technical testing and Week 8 public demos. | Jerome M. Magdadaro & Merry Apple G. Edaño | October 23, 2026 | Completed |
| 3 | Continue public user survey distribution and track response counts toward target sample size. | Alyza G. Pitogo, Jhemarsh Lee Conde & Francis Keith Banan | October 30, 2026 | In Progress |

| _________________________________ JHEMARSH LEE C. CONDE Documentation Lead / FGD Recorder Date: October 16, 2026 | _________________________________ KENNETH ROI P. NOVABOS, LPT Project Adviser Date: October 16, 2026 |
| --- | --- |

2.4 Documentation & Visual Evidence (Weeks 7–8)
Fig. 1  Sprint development of EcoGuide AI chatbot and administrative modules (Week 7)

Fig. 2 Testing the Statistical Tool to be used
Fig. 3 Public user survey deployment and initial respondent evaluation session (Week 8)
Fig. 4 Live EcoStep dual-tile harvester demonstration for public user respondents (Week 8)
Fig. 5 End-to-end hardware-software integration and first technical testing log with minimal errors (Week 7)
| SECTION 3 Weeks 9–10: Weekly Breakdown of System & Manuscript Outputs (Oct 19 – Oct 30, 2026) |
| --- |
3.1 Week 9 Outputs (October 19 – October 23, 2026)
During Week 9 (October 19 – October 23, 2026), the team focused on conducting live administrative prototype demonstrations and deploying the evaluation survey for system administrators while maintaining ongoing public user survey collection.
| Track | Weekly Deliverable / Output | Plain-English Impact & Proof |
| --- | --- | --- |
| System | Administrative Module Walkthrough & Live Demo | Demonstrated role-based access control, sensor diagnostics, hardware heartbeat monitoring, and report generation workflows to IT administrators. |
| System | Continuous Telemetry Stability During Field Demos | Maintained uninterrupted ESP32-to-Render cloud data ingestion and real-time dashboard visualization across consecutive demonstration sessions. |
| Research | Survey Demo & Deployment for System Administrators | Deployed the ISO/IEC 25010 technical evaluation questionnaire to target system administrators following hands-on system walkthroughs. |
| Manuscript | Ongoing Public User Survey Tracking & E-Portfolio Logging | Continued public user survey outreach and documented Week 9 administrator demo evidence in the E-Portfolio. |

3.2 Week 10 Outputs (October 26 – October 30, 2026) — Prototype 2 Milestone
Week 10 (October 26 – October 30, 2026) marked the Second Prototype & Manuscript Draft 2 checkpoint (51%–74% target). The team achieved 65.6% prototype completion (10.5 / 16 pts), collected all completed administrator survey forms, and continued distributing the public user survey to address remaining respondent quota gaps.
| Track | Weekly Deliverable / Output | Plain-English Impact & Proof |
| --- | --- | --- |
| System | 2nd Prototype (Midterms) Checkpoint Verification (65.6%) | Verified 7 fully implemented modules and 3 partially implemented/field-tested modules (10.5 / 16 pts), satisfying the 51%–74% Midterm requirement. |
| System | Post-Demo Minor Refinements & Threshold Prep | Addressed minor usability observations from administrator walkthroughs and prepared threshold alerting parameters for Finals completion. |
| Research | Collection of Administrator Surveys & Continued Public Survey | Collected completed evaluation questionnaires from system administrators and extended public user survey distribution to close respondent quota gaps. |
| Manuscript | Preliminary Survey Encoding & Midterms Portfolio Consolidation | Began encoding collected administrator survey responses into Chapter 2 statistical tables and consolidated Weeks 7–10 portfolio records. |

3.3 Documentation & Visual Evidence (Weeks 9–10)

Fig. 6 Complete Admin Survey Google Sheet (Week 10)
Fig. 7 Week 10 Second Prototype (70.8%) verification summary and E-Portfolio log update (Week 10)
Fig. 8 Collected administrator survey instruments and ongoing public user survey distribution (Week 10)
Fig. 9 Live administrative feature demonstration (Week 9)

| SECTION 4 Consolidated Midterms Portfolio Completion Sign-Off (Weeks 7–10) |
| --- |

| Authenticity & Verification Statement All weekly accomplishment logs, Appendix M module checks, Focus Group Discussion records, research milestones, and software deliverables documented in this Weeks 7–10 (Midterms) portfolio represent the authentic work of Group 3 under PC 4114 (Capstone Project and Research 2) for the First Semester of Academic Year 2026–2027. |
| --- |

| _________________________________ LORD JASON G. RIVERAL Project Manager Date: October 30, 2026 | _________________________________ KENNETH ROI P. NOVABOS, LPT Capstone Project Adviser (Technical Mentor) Date: October 30, 2026 |
| --- | --- |

| _________________________________ IRIS L. GULBE, Co. Eng., MSIT, LPT, Ph.D Capstone Adviser / PC 4114 Course Instructor Date: October 30, 2026 |
| --- |
