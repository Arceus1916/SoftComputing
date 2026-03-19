# ResNet-18 Architecture Explanation

This document details the Neuro-Fuzzy architectural principles utilized by the ResNet-18 model for otolith classification within the `Data/resnet_analysis/` pipeline.

## 1. Overview
The ResNet-18 model is a Convolutional Neural Network (CNN) variant introducing **Residual Connections**. These connections allow the network to train much deeper network topologies without suffering from the vanishing gradient problem. The model adapts to image data generated from fish otoliths to learn deep spatial hierarchy patterns. 

## 2. Mathematical Foundation

### 2.1 Convolution Operation
The fundamental operation in ResNet is the 2D spatial convolution across the otolith image channels. Let $I$ represent an input image and $K$ a two-dimensional filter (kernel) of size $M \times N$. The discrete convolution operation is defined as:

$$S(i, j) = (I * K)(i, j) = \sum_{m=0}^{M-1} \sum_{n=0}^{N-1} I(i - m, j - n) K(m, n)$$

### 2.2 Residual Block (Skip Connection)
In a traditional feedforward neural network, the output of an $L$-th layer, $H_L(x)$, maps the transformations applied by stacked weight layers. In ResNet, a shortcut connection is added around these layers.

If $\mathcal{F}(x, \{W_i\})$ represents the residual mapping to be learned (i.e. the output of the convolutional layers inside the block), the actual output of the residual block $y$ is:

$$y = \mathcal{F}(x, \{W_i\}) + x$$

When the dimensions of $x$ and $\mathcal{F}$ differ, a linear projection matrix $W_s$ (often implemented as a $1 \times 1$ convolution) is used to match dimensions:

$$y = \mathcal{F}(x, \{W_i\}) + W_s x$$

This effectively forces the network layers to model the **residual** difference rather than the absolute target function, hence simplifying identity mappings since the weights can simply trend to zero if the mapping is close to identity.

### 2.3 Activation and Batch Normalization
Each convolutional layer within the blocks is heavily supported by Batch Normalization (BN) and ReLU activation $f(x) = \max(0, x)$. Batch normalization stabilizes learning by normalising the mean and variance across batches:

$$\hat{x}_i = \frac{x_i - \mu_\mathcal{B}}{\sqrt{\sigma_\mathcal{B}^2 + \epsilon}}$$
$$y_i = \gamma \hat{x}_i + \beta$$

## 3. ResNet-18 Topology for Otoliths

The network encompasses exactly 18 deep trainable layers:
1. **Conv1**: Initial $7 \times 7$ convolution (stride 2), outputting 64 feature maps, followed by a $3 \times 3$ max-pooling operation. This drastically downsamples spatial size.
2. **Layer 1-4 (Residual Blocks)**: Four successive blocks consisting of pair-wise $3 \times 3$ convolutions. Each layer contains two blocks, sequentially doubling the feature channels $(64 \rightarrow 128 \rightarrow 256 \rightarrow 512)$ while halving spatial resolution.
3. **Adaptive Avg Pool**: An Average Pooling layer squashes spatial dimensions to $1 \times 1$, flattening the residual representation.
4. **Fully Connected Output**: The linear mapping transforming the 512-dimensional vector to raw unnormalized logits $L_{cls}$ matching the specific number of species classes.

## 4. Objective Function (Neuro-Fuzzy Cross Entropy)
For a multi-class categorization of specific otolith shapes, ResNet outputs probabilities mapping to $C$ classes using the Softmax function:

$$P(\text{class } i) = \frac{e^{z_i}}{\sum_{j=1}^{C} e^{z_j}}$$

The network parameters $\theta$ are updated via Backpropagation using Cross-Entropy Loss to minimize discrepancy against the ground-truth $y$:

$$\mathcal{L} = - \sum_{i=1}^{C} y_i \log(P_i)$$

This model establishes robustness via strong inductive biases towards spatial adjacency which helps identify textures, ridges, and macroscopic morphology patterns.
