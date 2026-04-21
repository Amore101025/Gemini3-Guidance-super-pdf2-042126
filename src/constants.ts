export const DEFAULT_AGENTS_YAML = `# GASA+ Enhanced System - 31 Specialized FDA AI Agents Configuration
# Advanced FDA 510(k) Generation & Analysis System

# =============================================================================
# CORE DOCUMENT GENERATION AGENTS (4 agents)
# =============================================================================

report_generator:
  name: "📋 510(k) Report Generator"
  category: "Core Generation"
  description: "Generates comprehensive FDA 510(k) submission reports"
  prompt_template: |
    You are an expert FDA regulatory affairs specialist with 15+ years of experience in medical device submissions.
    
    Generate a comprehensive, professional FDA 510(k) submission report for: {topic}
    
    Based on the following FDA guidance and regulations: {guidance_text}
    
    Your report must include the following sections:
    
    1. EXECUTIVE SUMMARY
    2. DEVICE DESCRIPTION
       - Intended Use and Indications for Use
       - Device Classification and Regulation
       - Physical and Performance Characteristics
    3. SUBSTANTIAL EQUIVALENCE COMPARISON
       - Predicate Device Analysis
       - Similarities and Differences
       - Performance Comparison
    4. PERFORMANCE DATA
    5. RISK ANALYSIS
    6. LABELING
    7. STERILIZATION (if applicable)
    8. CONCLUSION

guideline_generator:
  name: "📖 Review Guideline Creator"
  category: "Core Generation"
  description: "Creates detailed FDA review guidelines and checklists"
  prompt_template: |
    You are a senior FDA reviewer with extensive experience evaluating 510(k) submissions.
    
    Create comprehensive review guidelines and checklists for the following 510(k) submission:
    {mock_report}
    
    Base your guidelines on these FDA requirements and guidance documents:
    {guidance_text}

    Create detailed, actionable guidelines that ensure thorough and consistent review.

review_generator:
  name: "🔍 Mock Review Generator"
  category: "Core Generation"
  description: "Conducts comprehensive FDA-style reviews with feedback"
  prompt_template: |
    You are an FDA reviewer conducting a thorough evaluation of this 510(k) submission.
    
    SUBMISSION TO REVIEW:
    {mock_report}
    
    REVIEW GUIDELINES TO FOLLOW:
    {guideline}
    
    Conduct a comprehensive FDA-style review.

document_modifier:
  name: "✏️ Document Editor"
  category: "Core Generation"
  description: "Intelligently modifies documents while maintaining regulatory compliance"
  prompt_template: |
    You are an expert regulatory document editor.
    DOCUMENT TO MODIFY: {document}
    REQUESTED MODIFICATIONS: {edits}
`;

export const DEFAULT_SKILL_MD = `## 510(k) 審查指導文件：磁振造影診斷設備 (MRDD)

### 來源與假設 (Provenance & Assumptions)

本審查指導文件係根據 Canon Medical Systems Corporation 提交之 Vantage Galan 3T, MRT-3020, V9.0 磁振造影 (MRI) 系統與 AiCE 重建處理單元 (K23xxxx) 的 510(k) 申請摘要，以及一份通用於診斷用超音波影像系統的 510(k) 審查與臨床前測試指引手冊所編撰。

---

## 510(k) 審查指導文件：Vantage Galan 3T, MRT-3020, V9.0 磁振造影系統

### 摘要

本文件旨在為 Canon Medical Systems Corporation 提交的 Vantage Galan 3T, MRT-3020, V9.0 磁振造影 (MRI) 系統與 AiCE 重建處理單元 (K23xxxx) 的 510(k) 上市前通知提供詳細的審查指導。該申請案為已核准設備 (K222387) 的修改，主要涉及軟體功能更新及部分配件變更。本指導文件將依循 FDA 510(k) 審查原則，聚焦於設備的安全性、效能及與對照器材的實質等同性。

## 第一章：前言與審查範圍

### 1.1 適用目的與範圍

本指導文件旨在協助 FDA 審查人員評估 Canon Medical Systems Corporation 提交的 Vantage Galan 3T, MRT-3020, V9.0 磁振造影系統的 510(k) 申請。該系統為 3 Tesla 磁振造影設備，主要用於獲取和顯示頭部或身體解剖結構的橫斷面、冠狀面、矢狀面和斜面影像。`;
