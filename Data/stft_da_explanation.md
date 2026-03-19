# STFT-DA Architecture Explanation

This document details the signal-processing methodology for otolith classification based on Short-Time Fourier Transform coupled with Discriminant Analysis (STFT-DA), generated in `Data/stft_da_analysis/`.

## 1. Overview
In contrast to convolution-based feature extractors that observe spatial pixel data directly, this method collapses 2D otolith imagery into a dynamic 1-Dimensional sequence representative of the boundary geometry. This representation undergoes spectral density characterization via **Short-Time Fourier Transform (STFT)**, which are evaluated linearly using **Discriminant Analysis (DA)**.

## 2. 1D Contouring
### 2.1 Spatial Binarization & Barycenter
The grayscale otolith image is subjected to a binary threshold. A discrete border vector function spanning the outermost pixel coordinates defines $\langle C_x, C_y \rangle$. The center of mass (Barycenter), denoted $(x_c, y_c)$, is found by evaluating image moments:

$$x_c = \frac{m_{10}}{m_{00}}, \quad y_c = \frac{m_{01}}{m_{00}}$$

### 2.2 Boundary Radii Extraction
The spatial coordinates of the boundary pixels $(x_i, y_i)$ are converted from Cartesian to Polar Coordinates originating from the barycenter. The radius lengths characterize the unique peaks and crevices of the otolith:
$$r_i = \sqrt{(x_i - x_c)^2 + (y_i - y_c)^2}$$
$$\theta_i = \tan^{-1}\left(\frac{y_i - y_c}{x_i - x_c}\right)$$

These coordinates are interpolated across a generic normalized length of 1,000 angular domains strictly spanning $-\pi$ to $\pi$ to yield the 1D morphological wave, $r(\theta)$.

## 3. Spectral Decomposition (STFT)
Because otolith indentations are localized morphometric anomalies rather than universal, traditional Discrete Fourier Transforms lose their temporal (angular) locations. STFT preserves structural locality by slicing the signal in shifting segments using an overlapping Gaussian window $w(n)$. 

For the sampled discrete signal $r[n]$, the STFT is mathematically expressed as:

$$X(m, \omega) = \sum_{n=-\infty}^{\infty} r[n] w[n-m] e^{-j\omega n}$$
Where $m$ indexes the segmentation frame, and $\omega$ reflects angular frequency parameters.

### 3.1 Feature Parsing (MAXABS / MAXANG)
The continuous STFT outputs complex spectral numbers. These segments are processed to yield standardized values relative to the average spectral output utilizing Z-Scores. For every distinct framing segment $k$:
- **MAXABS**: $\max_\omega \left( \frac{|X(k, \omega)| - \mu_{\text{abs}}}{\sigma_{\text{abs}}} \right)$
- **MAXANG**: $\max_\omega \left( \frac{\angle X(k, \omega) - \mu_{\text{ang}}}{\sigma_{\text{ang}}} \right)$

Using specific overlaps (e.g. 100 pt window with 40 point overlap sliding over 1000 uniform samples) generates exactly 16 segments. Both MAXABS and MAXANG provide exactly 16 features each per otolith, concatenating into a distinct feature magnitude vector $\vec{V}$ with exactly 32 morphological attributes perfectly capturing the structural signatures.

## 4. Linear Discriminant Analysis Classification
To draw hard classification rules from the multi-dimensional vector $\vec{V}$, **Linear Discriminant Analysis (LDA)** applies eigenvalue logic directly onto class covariances. LDA seeks to model differences in groups by finding a linear combination $\vec{w}$ of features that maximizes separation.

### 4.1 Covariance Maximization
To maximize the separation, LDA evaluates the *between-class scatter matrix* ($S_B$) against the *within-class scatter matrix* ($S_W$):
$$S_B = \sum_{c=1}^{C} N_c (\bar{V}_c - \bar{V})(\bar{V}_c - \bar{V})^T$$
$$S_W = \sum_{c=1}^{C} \sum_{v \in c} (V - \bar{V}_c)(V - \bar{V}_c)^T$$

The optimal projection coefficients are obtained corresponding to the largest eigenvalues $\lambda$ in the generalized eigenproblem:
$$S_B \vec{w} = \lambda S_W \vec{w}$$

Once mapped, boundary classifications occur via Bayes Decision Theory yielding distinct otolith species probabilities purely mapped off structural wave patterns.
